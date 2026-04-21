# Build stage
FROM ghcr.io/sloretz/ros:humble-ros-core AS build_stage

# Install build dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    cmake \
    python3-colcon-common-extensions \
    git \
    ros-humble-rmw-cyclonedds-cpp \
    ros-humble-rosidl-generator-dds-idl \
    libyaml-cpp-dev \
    && rm -rf /var/lib/apt/lists/*

# Create workspace and copy local packages
WORKDIR /ros2_ws/src
COPY g1_description/g1_description g1_description
COPY unitree_description unitree_description

# Build the workspace
WORKDIR /ros2_ws
RUN . /opt/ros/humble/setup.sh && colcon build

# Copy and build unitree_ros2 message packages
WORKDIR /unitree_ros2_build
COPY unitree_ros2/cyclonedds_ws/src/unitree src/unitree
RUN . /opt/ros/humble/setup.sh && colcon build

# Runtime stage
FROM ghcr.io/sloretz/ros:humble-ros-core

RUN apt-get update && apt-get install -y \
    ros-humble-rmw-cyclonedds-cpp \
    ros-humble-robot-state-publisher \
    ros-humble-joint-state-publisher \
    ros-humble-xacro \
    && rm -rf /var/lib/apt/lists/*

# Copy the build artifacts
COPY --from=build_stage /ros2_ws/install /ros2_ws/install
COPY --from=build_stage /unitree_ros2_build/install /unitree_ros2_build/install

# Set up entrypoint
RUN echo '#!/bin/bash\nset -e\nsource "/opt/ros/humble/setup.bash"\nsource "/ros2_ws/install/setup.bash"\nsource "/unitree_ros2_build/install/setup.bash"\nexec "$@"' > /ros_entrypoint.sh
RUN chmod +x /ros_entrypoint.sh

ENTRYPOINT [ "/ros_entrypoint.sh" ]
CMD [ "bash" ]
