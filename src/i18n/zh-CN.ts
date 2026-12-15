export const zhCN = {
  "editor.media.title": "媒体库",
  "editor.media.empty": "还没有素材",
  "editor.preview.title": "预览",
  "editor.preview.empty": "预览区",
  "editor.preview.emptyScene": "当前时刻无画面",
  "editor.preview.zeroLayers": "活动图层：0",
  "editor.preview.notReady": "媒体源未就绪",
  "editor.timeline.title": "时间线",
  "editor.timeline.emptyTrack": "空轨道",
  "editor.track.video": "视频轨",
  "editor.track.audio": "音频轨",
  "editor.transport.play": "播放",
  "editor.transport.pause": "暂停",
  "editor.transport.undo": "撤销",
  "editor.transport.redo": "重做",
} as const;

export type MessageKey = keyof typeof zhCN;
