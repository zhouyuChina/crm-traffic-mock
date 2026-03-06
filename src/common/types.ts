/** 坐席状态 */
export type PeerStatus = 'idle' | 'offline' | 'ringing' | 'in_call' | 'disconnected';

/** 坐席信息 */
export interface PeerInfo {
  extension: string;
  name: string;
  status: PeerStatus;
}

/** 通话信息 */
export interface CallInfo {
  extension: string;
  calledNumber: string;
  duration: string;
  status: string;
}

/** 场景时间线节点 */
export interface TimelineNode {
  /** 触发时间（秒，相对于场景开始） */
  at: number;
  /** 坐席状态覆盖 */
  peers?: Partial<Record<string, PeerStatus>>;
  /** 来电数据（null 表示无通话） */
  curcall_in?: CallInfo | null;
  /** 去电数据（null 表示无通话） */
  curcall_out?: CallInfo | null;
}

/** 场景配置 */
export interface ScenarioConfig {
  name: string;
  description: string;
  /** 场景总时长（秒），到期后循环或回到 idle */
  duration: number;
  /** 是否循环播放 */
  loop?: boolean;
  /** 默认坐席列表 */
  peers: PeerInfo[];
  /** 时间线 */
  timeline: TimelineNode[];
}

/** 请求日志条目 */
export interface RequestLogEntry {
  timestamp: string;
  method: string;
  url: string;
  statusCode: number;
  duration: number;
  scenario: string;
}
