# ClipPilot ｜海外短视频剪辑工作台

把一段带字幕的故事剪成英文竖屏短片。创作者可以逐句对照原片、纠正模型生成的旁白，再导出带英文配音的 MP4 和可追溯的时间轴。

[**35 秒产品演示**](demo/walkthrough.mp4) · [1080p 高清版](showcase/ClipPilot-Demo-35s.mp4) · [15 秒英文短片](showcase/The-Bridge-15s.mp4) · [产品设计](docs/PRD.md) · [策略实验](docs/results.md) · [竞品对照](docs/research.md)

[![ClipPilot 演示《桥上》：40 秒剪成 15 秒，该留哪一幕？](showcase/ClipPilot-cover.jpg)](demo/walkthrough.mp4)

**为什么把 85 分的打斗镜头换成 31 分的道歉？** 前者动作更强，后者解释了她为什么松手。演示还记录了一次英文改稿。Qwen 把机械手抓住男主的画面写成了关门，编辑回看原片后改写了这句旁白。

《桥上》改编自 [Tears of Steel](https://mango.blender.org/) · (CC) Blender Foundation | mango.blender.org · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)。素材经过重新剪辑和竖屏构图。演示最后 15 秒按导出时间轴重新配音、混音和制作字幕。[查看工作台直出](showcase/ClipPilot-export-15s.mp4) · [查看素材、打分和剪辑记录](showcase/README.md)

## 用原创样片复现选段实验

内置的《Relay 09》是独立制作的 40 秒原创样片，用于对照不同选段策略。第 10 秒通信中断，第 25 秒出现蓝色信号，第 35 秒揭示另一台探测器。加入模拟干扰后，融合分排名前三的片段可能漏掉结尾。[原创素材](demo/relay.mp4) · [15 秒导出](demo/clip.mp4) · [英文字幕](demo/clip.srt) · [剪辑时间轴](demo/timeline.json) · [实验结果](docs/results.md)

## 运行

已在 Windows、Python 3.11 上验证。安装基础依赖后可直接使用样片、规则选段和字幕摘录。Windows 双击 start.cmd 也可启动基础版。浏览器打开 http://127.0.0.1:7864 。

~~~powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python app.py
~~~

要使用本地模型，先在同一目录执行以下命令，然后重新启动服务。下载器校验固定版本的 [Qwen2.5-0.5B-Instruct ONNX](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct) 权重和分词器，模型约 512 MB。使用 CPU 推理，无需 API 密钥。

~~~powershell
.venv\Scripts\python -m pip install -r ai.txt
.venv\Scripts\python download.py
~~~

1. 保留内置样片，或点击「导入素材」选择自有 MP4 和 UTF-8 SRT。建议使用英文字幕。单次上传共 300 MB 以内，片长 3 秒至 10 分钟。
2. 开启 **英文改写（Qwen）**，选择平台、风格、策略和时长，点击 **应用并选段**。默认预览使用字幕摘录。修改参数时保留现有稿件，重新选段成功后替换。
3. 点击时间轴缩略图增减片段，拖动刻度尺定位。点击时间码单独回看某段，按空格播放或暂停。用原字幕核对解说和剧情草稿。每段最多 18 个英文单词，建议 6–10 词。
4. 点击右上角的 **导出视频**。Windows 配音使用系统英语语音，其他环境可静音导出。输出 540 × 960、24 fps 的 H.264/AAC 文件，替换原声。下载 SRT、时间轴和分析记录可继续编辑。

## 工作流

~~~mermaid
flowchart LR
 A[MP4] --> B[FFmpeg 帧差]
 C[SRT] --> D[字幕线索]
 B --> E[候选排序]
 D --> E
 E --> F[本地 Qwen 或字幕摘录]
 F --> G[格式与数字核验]
 G --> H[人工复核]
 H --> I[配音与竖屏合成]
~~~

- **engine.py** 负责选段和导出，**writer.py** 用 ONNX Runtime 推理，解码逻辑改编自 [QualityRAG](https://github.com/whcmy/QualityRAG)。**app.py** 提供本地接口。前端使用原生 JS。
- 仓库已包含渲染好的视频。若要重绘原创样片，安装 moderngl 并在支持 OpenGL 3.3 的设备上运行 `python make_demo.py`。着色器位于 [art/relay.frag](art/relay.frag)。**benchmark.py** 在已安装模型及 Windows 英语语音时复现实验并重新生成样例结果。运行 `python -m unittest -v` 检查字幕、选段、错误回退和导出。
- 视频与中间文件保存在本机 runs/，未自动清除。关闭服务后可按项目清理。请仅处理可信且拥有使用权的素材。单机演示服务没有多用户权限隔离，请勿暴露到公网。
- 画面分数衡量运动变化。模型读取字幕，无法识别无字幕画面中的人物或对白。无字幕时支持按画面选段与手写英文稿。当前未接入语音识别、Dify、自动发布或线上流量数据。
