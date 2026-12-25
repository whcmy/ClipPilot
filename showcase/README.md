# ClipPilot ·《桥上》剪辑演示

**[播放 35 秒产品演示](../demo/walkthrough.mp4)**　·　[1080p 高清版](ClipPilot-Demo-35s.mp4)　·　[单看 15 秒英文成片](The-Bridge-15s.mp4)　·　[对比工作台直出](ClipPilot-export-15s.mp4)

一段 40 秒的科幻剧情只能留 15 秒。动作最激烈的镜头，能讲清他们为什么停手吗？

## 素材与取舍

把 [The Bridge.mp4](The%20Bridge.mp4) 和 [The Bridge.srt](The%20Bridge.srt) 一起导入 ClipPilot。片源已按镜头人工重构为竖屏，去掉了原声。英文 SRT 是为这版剪辑写的剧情描述。选用 TikTok、悬疑、字幕 + 画面、15 秒，开启 Qwen 英文改写。

| 素材位置 | 本次综合分 | 剪辑决定 |
| --- | ---: | --- |
| 00–05 秒 | 75 | 机械手抓住男主，先交代危险 |
| 10–15 秒 | 73 | 闪回两人的争执，交代四十年前的心结 |
| 20–25 秒 | 85 | 机器冲进大厅。动作激烈，无法收束两人的故事，取消选择 |
| 30–35 秒 | 31 | 补回道歉和松手，让开头的动作有回应 |

综合分取字幕线索分的 55% 和画面变化分的 45%。数值仅用于本次素材内排序。英文首句草稿写到关门，回看后改为 “She could crush him with one hand.” 三句都经过人工修订。界面里的词汇重合度只能辅助复核。

## 制作边界

前 20 秒以本机工作台实际运行画面为基础，压缩了等待时间，后期加入镜头缩放、操作指针、点击声和中文说明。后 15 秒同步对照原电影宽幅镜头与竖屏剪辑。宽幅镜头仅供观众比较构图。

[分析记录](ClipPilot-analysis.json) 包含八段打分和 Qwen 初稿。[时间轴](ClipPilot-timeline.json) 及 [工作台字幕](ClipPilot-15s.srt) 记录最终选段和文字。直出文件保留工作台画面、字幕和系统配音。展示版按同一时间轴从输入素材重新合成，改为逐句字幕，另配英语旁白、原创配乐和拟音。声音由 OpenAI Sound 生成，后期混音。[展示版字幕](The-Bridge-15s.srt) 与配音分句对应。

## 片源署名

改编自 [Tears of Steel](https://mango.blender.org/) (CC) Blender Foundation | mango.blender.org。原作采用 [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/) 授权，详见[原作授权页](https://mango.blender.org/sharing/)。使用 [Shaka 演示资源中的独立视频轨](https://storage.googleapis.com/shaka-demo-assets/tos-ttml/dash.mpd)。片段经过重新选取、调序、裁切、调色，配以新编解说与字幕。未使用原片音轨。
