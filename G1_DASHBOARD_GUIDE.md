# G1 Robot Dashboard Guide

I have built a custom, high-tech dashboard for your Unitree G1 setup. This dashboard allows you to visualize joint data streams, node topology, and system health in real-time.

## Features
- **Joint Streams**: High-frequency charts for real-time joint positions.
- **Node Network**: Visual representation of active ROS 2 nodes.
- **Telemetry Log**: Live terminal output of system events and bridge status.
- **Premium Aesthetics**: Cyber-themed dark mode with glowing accents and smooth animations.

## How to Launch

### 1. Requirements
Ensure you have the robot-side bridge running (as per your main setup guide).

### 2. Launching the Dashboard
You can use the new Docker Compose file to start both the backend and frontend:

```bash
docker compose -f docker-compose.dashboard.yaml up --build
```

### 3. Accessing the UI
Once the containers are running, open your browser to:
- **Frontend**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:8000/docs](http://localhost:8000/docs) (for debugging)

## Project Structure
- `g1_dashboard/backend/`: FastAPI + ROS 2 Bridge.
- `g1_dashboard/frontend/`: React + Vite + Tailwind.
- `docker-compose.dashboard.yaml`: Orchestration for the local host UI.

---
**Tip**: If you are running this on a laptop remote from the robot, ensure your `ROS_DOMAIN_ID` and DDS configuration match the robot's settings.
