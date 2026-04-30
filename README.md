# Unitree G1 Teleop ROS 2

A comprehensive software stack for the Unitree G1 humanoid robot, featuring a distributed ROS 2 architecture for teleoperation, visualization, and real-time monitoring.


## 🏗️ High-Level Architecture

This project implements a distributed control and visualization pipeline for the Unitree G1 robot.

![System Architecture](./docs/images/architecture.png)

### 🤖 1. Robot Side (arm64 - 192.168.123.xxx)
The robot's onboard system (running in a `theconstructai/g1_description` container) handles the physical interface and state broadcasting:
- **G1 Hardware**: Collects raw data from joint encoders and IMU.
- **LowState Bridge**: Translates Unitree SDK messages into standard ROS 2 messages.
- **Robot State Publisher**: Processes the URDF to broadcast the `/tf` tree and `/joint_states`.

### 💻 2. Laptop Side (x86_64 - 192.168.123.xxx)
The visualizer and dashboard run locally on your laptop:
- **RViz2**: Visualizes the robot model and TF frames.
- **unitree_description**: Provides high-fidelity local meshes for rendering.
- **Docker Compose**: Orchestrates the visualization environment and the new [G1 Monitoring Dashboard](./G1_DASHBOARD_GUIDE.md).

### 🌐 3. Networking & Control
- **Transport**: Uses **CycloneDDS** over a private `192.168.123.x` subnet.
- **Remote Controller**: Physical control via the standard sequence (`L2+B` -> `L2+UP` -> `R2+A`).

## 🔄 Low-Level Data Flow

![Data Flow](./docs/images/data_flow.png)

This diagram illustrates the end-to-end data pipeline from the physical hardware to the 3D visualization:

1.  **Bridging**: The `lowstate_jointstate_bridge` (located in `g1_description/scripts/`) subscribes to the Unitree SDK's LowState C++ struct and publishes standard `sensor_msgs/JointState` messages.
2.  **DDS Orchestration**: `cyclonedds_robot.xml` and `cyclonedds_laptop.xml` configure the DDS participants to bind to specific network interfaces (eth0 for robot, NIC for laptop) to ensure discovery on the 192.168.123.x subnet.
3.  **Visualization Pipeline**:
    *   **Topics Published**: `/joint_states`, `/tf`, `/tf_static`, `/robot_description`.
    *   **Rendering**: RViz2 receives these topics and uses local meshes from `unitree_description` to render the live 3-D visualization with `pelvis` as the fixed frame.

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

## 📡 WebRTC Implementation for G1 Remote Control

This project leverages a modern WebRTC-based approach for secure, real-time remote control and telemetry of the Unitree G1 robot (firmware ≥1.5.1). The implementation and protocol details are based on the excellent reverse engineering and open-source work in the [legion1581/unitree_go2_ui](https://github.com/legion1581/unitree_go2_ui/tree/feat/g1_support) repository.

**Key points:**
- After binding your G1 robot to your Unitree account, you obtain a unique 16-byte key (via Bluetooth V3 protocol).
- This key is required for:
    - Secure WebRTC connections (data2=3 authentication step)
    - Secure Bluetooth (BLE) communication and configuration
- The key is fetched once and cached for future sessions.
- The WebRTC channel is used for:
    - Real-time video, telemetry, and remote control
    - Relaying BLE remote/gamepad inputs to the robot

**Reference:**
- Protocol and implementation details: [unitree_go2_ui (feat/g1_support branch)](https://github.com/legion1581/unitree_go2_ui/tree/feat/g1_support)
- Protocol docs: [bluetooth-v3.md](https://github.com/legion1581/unitree_go2_ui/blob/feat/g1_support/docs/bluetooth-v3.md), [remote-control.md](https://github.com/legion1581/unitree_go2_ui/blob/feat/g1_support/docs/remote-control.md)

This integration ensures compatibility with the latest G1 firmware and provides a secure, modern remote operation experience.

---
For detailed deployment instructions, see the [G1 SETUP GUIDE](./G1_SETUP_GUIDE.md).
