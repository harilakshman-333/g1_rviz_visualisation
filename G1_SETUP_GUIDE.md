# Unitree G1 Distributed Visualization & Teleop Setup

## 1. System Architecture
This setup uses a **distributed ROS 2 Humble** architecture to allow real-time visualization of the Unitree G1 humanoid robot on a remote laptop while the data processing runs on the robot's onboard system.

- **Robot (arm64):** Runs the Low-Level State Bridge and the Robot State Publisher.
- **Laptop (x86_64):** Runs the RViz2 visualization environment with high-fidelity meshes.
- **Transport:** CycloneDDS over a private 192.168.123.x subnet.

---

## 2. Robot-Side Setup (G1 Brain)

### Project Location
Files should be synchronized to `~/g1_teleop_ros/` on the robot.

### Self-Contained Build
Since external buildfarms can be unreliable, we use a self-contained Docker build.
- **Image Name:** `theconstructai/g1_description`
- **Build Command (on Robot):**
  ```bash
  sudo docker build -t theconstructai/g1_description -f g1_description/docker/Dockerfile .
  ```

### DDS Configuration
The robot uses [cyclonedds_robot.xml](./cyclonedds_robot.xml) to bind to its `eth0` interface (192.168.123.164).

---

## 3. Laptop-Side Setup (Visualization)

### RViz Configuration
The visualizer uses [g1.rviz](./g1_description/rviz/g1.rviz) to:
- Set **Fixed Frame** to `pelvis`.
- Show **RobotModel** and **TF** trees.
- Use local meshes from the `unitree_description` package.

### Launch Command
```bash
# Allow GUI access
xhost +local:docker

# Start the visualizer
docker compose -f docker-compose.laptop.yaml up
```

---

## 4. Network & Communication

| Parameter | Value |
| :--- | :--- |
| **Robot IP** | `192.168.123.164` |
| **Laptop IP** | `192.168.123.100` |
| **DDS Implementation** | `rmw_cyclonedds_cpp` |
| **Firewall** | Must be **Disabled** (`sudo ufw disable`) on the laptop. |

---

## 5. Deployment Guide

### Startup Sequence:
1. **On Robot:** Power on, wait for initialization.
2. **On Robot (SSH):**
   ```bash
   # Run the bridge in the background
   sudo docker run -d --name lowstate_bridge --privileged --net=host -v ~/g1_teleop_ros/cyclonedds_robot.xml:/cyclonedds.xml -e RMW_IMPLEMENTATION=rmw_cyclonedds_cpp -e CYCLONEDDS_URI=file:///cyclonedds.xml theconstructai/g1_description /ros_entrypoint.sh /bin/bash -lc 'source /ros2_ws/install/setup.bash && source /unitree_ros2_build/install/setup.bash && ros2 run g1_description lowstate_jointstate_bridge'
   
   # Run the state publisher
   sudo docker run -d --name robot_state_publisher --privileged --net=host -v ~/g1_teleop_ros/cyclonedds_robot.xml:/cyclonedds.xml -e RMW_IMPLEMENTATION=rmw_cyclonedds_cpp -e CYCLONEDDS_URI=file:///cyclonedds.xml theconstructai/g1_description /ros_entrypoint.sh /bin/bash -lc 'source /ros2_ws/install/setup.bash && ros2 launch g1_description robot_state_publisher.launch.py'
   ```
3. **On Remote Controller:** Use the sequence `L2+B` -> `L2+UP` -> `R2+A`.
4. **On Laptop:** Run the `docker compose` command listed above.

---

## 6. Remote Controller Shortcuts (v1.4.4)

| Action | Combination |
| :--- | :--- |
| **Damping Mode** | `L2 + B` |
| **Ready/Neutral Posture** | `L2 + D-pad UP` |
| **Motion/Stand Mode** | `R2 + A` |
| **Toggle Walk Mode** | `START` |
| **Debug Mode** | `L2 + R2` |

---

## 7. Teardown / Cleanup
To stop the services and release the robot's resources, follow these steps:

### Stop the Robot Containers (via SSH):
```bash
sudo docker stop lowstate_bridge robot_state_publisher
sudo docker rm lowstate_bridge robot_state_publisher
```

### Stop the Laptop Visualization:
Simply press **`Ctrl + C`** in the terminal where the `docker compose` command is running.
