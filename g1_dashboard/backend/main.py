import asyncio
import json
from typing import List, Dict
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import JointState
from rclpy.qos import QoSProfile, QoSReliabilityPolicy
import threading

app = FastAPI()

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ROS2Backend(Node):
    def __init__(self):
        super().__init__('dashboard_backend')
        self.joint_data = {}
        self.node_graph = {"nodes": [], "links": []}
        
        qos = QoSProfile(
            depth=10,
            reliability=QoSReliabilityPolicy.BEST_EFFORT
        )
        
        self.create_subscription(
            JointState,
            '/joint_states',
            self.joint_state_callback,
            qos
        )
        
        # Timer to update node graph every 5 seconds
        self.create_timer(5.0, self.update_node_graph)

    def joint_state_callback(self, msg: JointState):
        data = {
            "timestamp": msg.header.stamp.sec + msg.header.stamp.nanosec * 1e-9,
            "joints": {}
        }
        for name, pos in zip(msg.name, msg.position):
            data["joints"][name] = pos
        self.joint_data = data

    def update_node_graph(self):
        nodes = self.get_node_names_and_namespaces()
        graph_nodes = []
        graph_links = []
        
        node_map = {}
        for i, (name, ns) in enumerate(nodes):
            full_name = f"{ns}/{name}".replace("//", "/")
            graph_nodes.append({"id": full_name, "name": name, "type": "node"})
            node_map[full_name] = i
            
        # Very basic link discovery (this could be much more complex via topic matching)
        # For simplicity, we'll just list the nodes for now.
        # A more advanced version would look at pub/sub matches.
        
        self.node_graph = {"nodes": graph_nodes, "links": graph_links}

ros_node = None

def ros_thread():
    global ros_node
    rclpy.init()
    ros_node = ROS2Backend()
    rclpy.spin(ros_node)
    ros_node.destroy_node()
    rclpy.shutdown()

@app.on_event("startup")
async def startup_event():
    threading.Thread(target=ros_thread, daemon=True).start()

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except:
                pass

manager = ConnectionManager()

@app.get("/api/nodes")
async def get_nodes():
    if ros_node:
        return ros_node.node_graph
    return {"nodes": [], "links": []}

@app.websocket("/ws/data")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            if ros_node and ros_node.joint_data:
                await websocket.send_json({
                    "type": "joint_data",
                    "data": ros_node.joint_data
                })
            await asyncio.sleep(0.1)  # 10Hz update
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        print(f"WS Error: {e}")
        manager.disconnect(websocket)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
