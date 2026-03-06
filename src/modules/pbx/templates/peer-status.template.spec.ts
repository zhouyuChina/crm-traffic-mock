import { renderPeerStatus } from './peer-status.template.js';
import { PeerInfo } from '../../../common/types.js';

describe('renderPeerStatus', () => {
  it('应返回包含颜色图例的 HTML', () => {
    const peers: PeerInfo[] = [];
    const html = renderPeerStatus(peers);

    expect(html).toContain("綠色-待機");
    expect(html).toContain("紅色-離線");
    expect(html).toContain("紫色-振鈴");
    expect(html).toContain("藍色-通話中");
    expect(html).toContain("灰色-斷線");
  });

  it('应返回包含 table 结构的 HTML', () => {
    const peers: PeerInfo[] = [
      { extension: '1001', name: '張三', status: 'idle' },
    ];
    const html = renderPeerStatus(peers);

    expect(html).toContain('<table border="1">');
    expect(html).toContain('<tr><th>分機</th><th>狀態</th><th>姓名</th></tr>');
    expect(html).toContain('</table>');
  });

  it('应正确渲染各种坐席状态', () => {
    const peers: PeerInfo[] = [
      { extension: '1001', name: '張三', status: 'idle' },
      { extension: '1002', name: '李四', status: 'in_call' },
      { extension: '1003', name: '王五', status: 'offline' },
      { extension: '1004', name: '趙六', status: 'ringing' },
      { extension: '1005', name: '陳七', status: 'disconnected' },
    ];
    const html = renderPeerStatus(peers);

    expect(html).toContain("<font color='green'>待機</font>");
    expect(html).toContain("<font color='blue'>通話中</font>");
    expect(html).toContain("<font color='red'>離線</font>");
    expect(html).toContain("<font color='purple'>振鈴</font>");
    expect(html).toContain("<font color='grey'>斷線</font>");
  });

  it('应包含分机号和姓名', () => {
    const peers: PeerInfo[] = [
      { extension: '1001', name: '張三', status: 'idle' },
    ];
    const html = renderPeerStatus(peers);

    expect(html).toContain('<td>1001</td>');
    expect(html).toContain('<td>張三</td>');
  });

  it('空坐席列表应只返回表头', () => {
    const html = renderPeerStatus([]);

    expect(html).toContain('<table border="1">');
    expect(html).toContain('<th>分機</th>');
    // 没有数据行
    expect(html).not.toMatch(/<td>\d+<\/td>/);
  });
});
