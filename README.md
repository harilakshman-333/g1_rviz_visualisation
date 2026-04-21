# Unitree G1 Teleop ROS 2

A comprehensive software stack for the Unitree G1 humanoid robot, featuring a distributed ROS 2 architecture for teleoperation, visualization, and real-time monitoring.

![System Architecture](./docs/images/architecture.png)

## 🏗️ System Architecture
This project uses a distributed ROS 2 Humble architecture:
- **Robot (arm64)**: Runs high-frequency state bridges and robot state publishers.
- **Laptop (x86_64)**: Runs high-fidelity RViz2 visualization and the custom Dashboard.
- **Communication**: CycloneDDS over a private 192.168.123.x subnet.

## 🚀 Quick Start

### 1. Robot Setup
Deploy the bridge on the G1 brain:
```bash
# On the robot
docker run -d --name lowstate_bridge ... (see setup guide)
```

### 2. Dashboard & Visualization
Launch the monitoring dashboard and RViz on your laptop:
```bash
# On your laptop
docker compose -f docker-compose.dashboard.yaml up --build
```
Access the dashboard at [http://localhost:3000](http://localhost:3000).

## 📂 Project Structure
- `g1_description/`: URDF models and joint state bridges.
- `g1_dashboard/`: Modern React dashboard for joint monitoring.
- `unitree_description/`: High-fidelity meshes for the G1 robot.

---
For detailed deployment instructions, see the [G1 SETUP GUIDE](./G1_SETUP_GUIDE.md).
