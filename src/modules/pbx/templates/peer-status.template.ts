import { PeerInfo } from '../../../common/types.js';

/** 状态到颜色的映射 */
const STATUS_COLOR: Record<string, string> = {
  idle: 'green',
  offline: 'red',
  ringing: 'purple',
  in_call: 'blue',
  disconnected: 'grey',
};

/** 状态到繁体中文的映射 */
const STATUS_LABEL: Record<string, string> = {
  idle: '待機',
  offline: '離線',
  ringing: '振鈴',
  in_call: '通話中',
  disconnected: '斷線',
};

/**
 * 生成坐席状态 HTML（模拟 PBX get_peer_status 响应）
 */
export function renderPeerStatus(peers: PeerInfo[]): string {
  const legend = [
    "<font color='green'>綠色-待機</font>",
    "<font color='red'> 紅色-離線</font>",
    "<font color='purple'> 紫色-振鈴</font>",
    "<font color='blue'> 藍色-通話中</font>",
    "<font color='grey'> 灰色-斷線</font>",
  ].join(',');

  const rows = peers
    .map((peer) => {
      const color = STATUS_COLOR[peer.status] || 'grey';
      const label = STATUS_LABEL[peer.status] || peer.status;
      return `<tr><td>${peer.extension}</td><td><font color='${color}'>${label}</font></td><td>${peer.name}</td></tr>`;
    })
    .join('\n');

  return `${legend}&nbsp; <br/>
<table border="1">
<tr><th>分機</th><th>狀態</th><th>姓名</th></tr>
${rows}
</table>`;
}
