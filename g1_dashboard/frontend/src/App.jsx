import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Activity, 
  Cpu, 
  Layers, 
  Zap, 
  Settings, 
  Box, 
  AlertCircle, 
  Network, 
  Terminal,
  ChevronRight,
  Monitor
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';

const JOINT_NAMES = [
  "left_hip_pitch_joint", "left_knee_joint", "left_ankle_pitch_joint",
  "right_hip_pitch_joint", "right_knee_joint", "right_ankle_pitch_joint",
  "waist_yaw_joint", "left_shoulder_pitch_joint", "right_shoulder_pitch_joint"
];

const COLORS = [
  "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", 
  "#ec4899", "#06b6d4", "#f43f5e", "#14b8a6"
];

function App() {
  const [jointData, setJointData] = useState([]);
  const [currentJoints, setCurrentJoints] = useState({});
  const [nodes, setNodes] = useState([]);
  const [status, setStatus] = useState('disconnected');
  const [activeTab, setActiveTab] = useState('streams');
  const ws = useRef(null);

  useEffect(() => {
    connectWS();
    fetchNodes();
    return () => ws.current?.close();
  }, []);

  const connectWS = () => {
    ws.current = new WebSocket(`ws://${window.location.hostname}:8000/ws/data`);
    
    ws.current.onopen = () => setStatus('connected');
    ws.current.onclose = () => {
      setStatus('disconnected');
      setTimeout(connectWS, 2000);
    };

    ws.current.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === 'joint_data') {
        const newDataPoint = {
          time: new Date().toLocaleTimeString().split(' ')[0],
          ...msg.data.joints
        };
        
        setCurrentJoints(msg.data.joints);
        setJointData(prev => {
          const updated = [...prev, newDataPoint];
          if (updated.length > 50) return updated.slice(1);
          return updated;
        });
      }
    };
  };

  const fetchNodes = async () => {
    try {
      const res = await fetch(`http://${window.location.hostname}:8000/api/nodes`);
      const data = await res.json();
      setNodes(data.nodes || []);
    } catch (e) {
      console.error("Failed to fetch nodes", e);
    }
  };

  return (
    <div className="flex h-screen w-screen bg-[#0a0a0c] text-slate-100 font-sans overflow-hidden">
      {/* Sidebar */}
      <div className="w-20 lg:w-64 border-r border-white/5 bg-[#0d0d10] flex flex-col items-center lg:items-stretch h-full py-6 transition-all">
        <div className="px-6 mb-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center cyber-glow">
            <Box size={24} className="text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight hidden lg:block">G1 CONSOLE</h1>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          <NavItem icon={<Activity size={20}/>} label="Joint Streams" active={activeTab === 'streams'} onClick={() => setActiveTab('streams')} />
          <NavItem icon={<Network size={20}/>} label="Node Graph" active={activeTab === 'nodes'} onClick={() => setActiveTab('nodes')} />
          <NavItem icon={<Terminal size={20}/>} label="Data Logs" active={activeTab === 'logs'} onClick={() => setActiveTab('logs')} />
          <NavItem icon={<Layers size={20}/>} label="Kinematics" />
          <NavItem icon={<Settings size={20}/>} label="System" />
        </nav>

        <div className="px-6 pt-6 border-t border-white/5">
          <div className="flex items-center gap-3 mb-4 hidden lg:flex">
            <div className={`w-2 h-2 rounded-full ${status === 'connected' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            <span className="text-sm font-medium text-slate-400 capitalize">{status}</span>
          </div>
          <div className="w-full h-24 bg-white/5 rounded-xl flex items-center justify-center mb-6 hidden lg:flex">
             <Activity className="text-white/20 animate-pulse" size={32} />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="h-20 border-b border-white/5 flex items-center justify-between px-8 bg-[#0a0a0c]">
          <div className="flex items-center gap-8">
             <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Main System</span>
                <span className="text-lg font-semibold">Real-time Visualization</span>
             </div>
             <div className="h-8 w-px bg-white/10" />
             <div className="flex gap-6">
                <Stat icon={<Cpu size={14}/>} label="CPU" value="12%" />
                <Stat icon={<Zap size={14}/>} label="Lat" value="4ms" />
                <Stat icon={<Monitor size={14}/>} label="GPU" value="34%" />
             </div>
          </div>
          <div className="flex items-center gap-4">
             <button className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm font-medium transition-colors border border-white/5">
                Export Data
             </button>
             <button className="px-4 py-2 bg-accent hover:bg-accent-bright rounded-lg text-sm font-bold text-white transition-all cyber-glow">
                Force Stop
             </button>
          </div>
        </header>

        {/* Dashboard Content */}
        <main className="flex-1 p-8 overflow-y-auto bg-gradient-to-br from-[#0a0a0c] to-[#0d0d12]">
          <AnimatePresence mode="wait">
            {activeTab === 'streams' && (
              <motion.div 
                key="streams"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-12 gap-6 h-full"
              >
                {/* Real-time Chart */}
                <div className="col-span-12 lg:col-span-8 glass-panel p-6 flex flex-col min-h-[400px]">
                  <div className="flex items-center justify-between mb-8">
                     <h2 className="text-lg font-bold flex items-center gap-2">
                        <Activity className="text-accent" size={20} />
                        Joint Position Streams
                     </h2>
                     <div className="flex gap-2">
                         {JOINT_NAMES.slice(0, 3).map((name, i) => (
                           <div key={name} className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                              {name.replace('_joint', '').replace(/_/g, ' ')}
                           </div>
                         ))}
                     </div>
                  </div>
                  <div className="flex-1 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={jointData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#2a2a30" vertical={false} />
                        <XAxis 
                          dataKey="time" 
                          stroke="#64748b" 
                          fontSize={10} 
                          tickLine={false} 
                          axisLine={false}
                        />
                        <YAxis 
                          stroke="#64748b" 
                          fontSize={10} 
                          tickLine={false} 
                          axisLine={false}
                          domain={[-3.14, 3.14]}
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#16161a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                          itemStyle={{ fontSize: '10px', color: '#fff' }}
                        />
                        <Legend />
                        {JOINT_NAMES.map((name, i) => (
                          <Line 
                            key={name}
                            type="monotone" 
                            dataKey={name} 
                            stroke={COLORS[i % COLORS.length]} 
                            dot={false} 
                            strokeWidth={2}
                            isAnimationActive={false}
                          />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Right Side Panel: Current Status */}
                <div className="col-span-12 lg:col-span-4 space-y-6">
                   <div className="glass-panel p-6">
                      <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                        <Activity className="text-accent" size={20} />
                        Active Joint Monitor
                      </h2>
                      <div className="space-y-4">
                        {JOINT_NAMES.slice(0, 7).map((name, i) => (
                          <JointValueItem 
                            key={name}
                            name={name.replace('_joint', '').replace(/_/g, ' ')} 
                            value={currentJoints[name]?.toFixed(3) || "0.000"} 
                            color={COLORS[i % COLORS.length]} 
                          />
                        ))}
                      </div>
                   </div>

                   <div className="glass-panel p-6 bg-accent/10 border-accent/20">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-xs font-bold text-accent uppercase tracking-wider mb-1">State Synchronizer</p>
                          <p className="text-xl font-bold">Optimal</p>
                        </div>
                        <Zap className="text-accent" />
                      </div>
                      <div className="mt-4 flex gap-1">
                        {[1,2,3,4,5,6,7,8,9,10,11,12].map(i => (
                          <div key={i} className={`h-1.5 flex-1 rounded-full ${i < 9 ? 'bg-accent' : 'bg-white/10'}`} />
                        ))}
                      </div>
                   </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'nodes' && (
              <motion.div 
                key="nodes"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="h-full glass-panel flex flex-col p-8"
              >
                <div className="flex items-center justify-between mb-8">
                   <div>
                      <h2 className="text-2xl font-bold">ROS 2 Node Network</h2>
                      <p className="text-slate-500">Live orchestration of robot processes</p>
                   </div>
                   <button onClick={fetchNodes} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                      <Activity size={20} />
                   </button>
                </div>

                <div className="flex-1 border border-white/5 rounded-2xl bg-black/40 flex items-center justify-center relative overflow-hidden">
                   <div className="absolute inset-0 opacity-10" 
                        style={{ backgroundImage: 'radial-gradient(circle, #3b82f6 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
                   
                   <div className="flex flex-wrap gap-8 justify-center p-10 max-w-4xl relative">
                      {nodes.length > 0 ? nodes.map((node, i) => (
                        <div key={node.id} className="group relative">
                           <div className="absolute -inset-2 bg-gradient-to-r from-accent to-blue-600 rounded-xl opacity-0 group-hover:opacity-20 blur transition-all" />
                           <div className="relative p-4 glass-panel flex flex-col items-center gap-3 w-40 text-center animate-in fade-in slide-in-from-bottom-2" 
                                style={{ animationDelay: `${i * 100}ms` }}>
                             <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center text-accent">
                                <Box size={20} />
                             </div>
                             <span className="text-sm font-bold truncate w-full">{node.name}</span>
                             <span className="text-[10px] text-slate-500 font-mono">OK</span>
                           </div>
                        </div>
                      )) : (
                        <div className="text-slate-500 flex flex-col items-center gap-4">
                           <Network size={48} className="text-white/10 hover:text-accent/40 transition-colors animate-pulse" />
                           <p>Discovering ROS 2 Topology...</p>
                        </div>
                      )}
                   </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'logs' && (
              <motion.div 
                key="logs"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full glass-panel bg-black border-white/10 p-6 flex flex-col"
              >
                  <div className="mb-4 flex items-center gap-2 text-slate-500">
                    <Terminal size={14} />
                    <span className="text-xs font-mono uppercase tracking-widest">Global Telemetry Log</span>
                  </div>
                  <div className="flex-1 font-mono text-[13px] leading-relaxed overflow-y-auto space-y-1 text-slate-400">
                    <p className="text-green-500">[SYSTEM] Initialization complete. Connected to local ROS 2 master.</p>
                    <p className="text-blue-400">[BRIDGE] Subscribed to /joint_states @ 500Hz</p>
                    <p className="text-blue-400">[BRIDGE] Subscribed to /lf/lowstate</p>
                    <p>[NODES] Discovery: g1_joint_state_bridge found</p>
                    <p>[NODES] Discovery: robot_state_publisher found</p>
                    <p className="text-yellow-500">[WARN] High latency detected in LF/lowstate (12ms)</p>
                    <p className="text-green-500">[INFO] Network topology stabilized.</p>
                    {jointData.slice(-5).map((d, i) => (
                      <p key={i}>[{d.time}] DATA_PKT: j_LHP 0.12, j_LK 1.54, j_LAP -0.21 ...</p>
                    ))}
                    <div className="animate-pulse flex items-center gap-2">
                       <div className="w-2 h-4 bg-accent" />
                    </div>
                  </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 group ${
        active ? 'bg-accent/10 text-accent border border-accent/20' : 'text-slate-400 hover:bg-white/5 hover:text-white border border-transparent'
      }`}
    >
      <div className={`transition-colors ${active ? 'text-accent' : 'text-slate-500 group-hover:text-white'}`}>
        {icon}
      </div>
      <span className="text-sm font-semibold hidden lg:block tracking-wide">{label}</span>
      {active && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-accent hidden lg:block" />}
    </button>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-lg border border-white/5">
      <div className="text-slate-500">{icon}</div>
      <span className="text-xs font-medium text-slate-400 uppercase tracking-tight">{label}:</span>
      <span className="text-xs font-bold font-mono">{value}</span>
    </div>
  );
}

function JointValueItem({ name, value, color }) {
  const floatVal = parseFloat(value);
  const percent = ((floatVal + 3.14) / 6.28) * 100;

  return (
    <div className="group">
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider group-hover:text-slate-300 transition-colors">{name}</span>
        <span className="text-[13px] font-mono font-bold">{value} <span className="text-[10px] text-slate-500">rad</span></span>
      </div>
      <div className="h-1 bg-white/5 rounded-full overflow-hidden flex">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          className="h-full rounded-full" 
          style={{ backgroundColor: color }} 
        />
      </div>
    </div>
  );
}

export default App;
