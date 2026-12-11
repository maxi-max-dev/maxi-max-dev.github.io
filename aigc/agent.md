# 任务：在这台 Windows 笔记本上，全本地做一部 1 分钟 AI 短片（练手，按和氏璧奖规格）

你是在 Max 的 Windows 笔记本上运行的 AI Agent。目标：把下面整条流水线在本机跑通，交出一部符合参赛规格的成片，并记下每一步的真实耗时。这是练手：不报名、不发布、不上传。

## 机器
- RTX 4060 Laptop 8GB 显存；16GB 单通道 DDR5（最紧的就是内存）；AMD 780M 核显
- 本地已装 Qwen4-35B-A3B 量化版。量化档、运行方式（Ollama / LM Studio / llama.cpp）、能不能看图都未知，第 0 阶段查清

## 成片规格（和氏璧奖 AIGC 短视频，以组委会章程为准）
- 竖屏 9:16，720×1280，H.264 MP4，24fps
- 60–90 秒（规则下限 1 分钟、上限 3 分钟）
- 中文配音，中文字幕烧进画面
- 片尾写「本片由 AI 生成」和所用模型（MiniMax H3 许可证要求公开内容标注机器生成）

## 规矩
1. 所有文件放在 D:\aigc-film\（没有 D 盘就用 C:\aigc-film\）。不要放进 OneDrive、桌面、文档。子目录：refs\ frames\ clips\ audio\ final\。
2. 同一时间只让一个大模型占内存：Qwen、ComfyUI、IndexTTS 轮流开，开下一个前完全关掉上一个。
3. 每一步记进 D:\aigc-film\log.md：做了什么、命令、开始和结束时间、耗时、内存峰值、产出路径、遇到的问题。
4. 下面这些必须停下问 Max，等他明确回答：
   - 下载或安装任何东西（第 0 阶段把清单一次性给他批，批过的不再问）
   - 改系统设置（页面文件）和重启
   - 登录、注册、付款，发布或上传到任何网站
   - 删除工作目录以外的文件
   - 剧本题材、剧本定稿、配音的参考声音（不许克隆任何真人的声音，只用 Max 提供并确认授权的样本）
   - 同一个报错换了 2 种办法还没解决
5. 不编造结果。没跑成就写没跑成，降级了就写明降级。
6. 调 Qwen 一律单轮：每次新开请求、关掉思考（reasoning_effort=off 或 enable_thinking=false；Ollama 用 "think": false）、用 JSON schema 约束输出。不要在一个长对话里连续追问，它会丢格式。

## 阶段 0：体检 + 一次性审批单（只查，不装不下）
- 查：Windows 版本；nvidia-smi（驱动、显存）；内存总量和插槽；各盘剩余空间；页面文件设置（Get-CimInstance Win32_ComputerSystem | Select AutomaticManagedPagefile；Get-CimInstance Win32_PageFileSetting）；git、python、ffmpeg 有没有装；Qwen4 怎么跑的（ollama list、LM Studio、llama-server），量化档名，有没有 mmproj 视觉文件。
- Qwen4 小测试：① 关思考，按提示词 P2 的 schema 输出 2 镜的镜头表，看是不是合法 JSON；② 上下文从 4096 开始，试 8192 能不能稳；③ 有视觉的话给一张图让它描述。
- 写 D:\aigc-film\00-体检与审批单.md 交给 Max：体检结果；要下载和安装的清单（名称、来源、大小、放哪），按体检结果删掉已装的；页面文件要怎么改；磁盘够不够（下载约 40GB，至少留 60GB 空闲）。然后停下等批。

审批单的下载清单：
| 项 | 来源 | 大小 | 放哪 |
| ComfyUI（≥0.31.0） | github.com/Comfy-Org/ComfyUI | 环境约 4GB | D:\aigc-film\ComfyUI |
| H3 DiT：minimax_h3_fl2va_pruned_w4a8_mixed.safetensors | huggingface.co/starsfriday/MiniMax-H3-w4a8 | 12.54GB | models\diffusion_models |
| 文本编码器：qwen3vl_4b_int8_convrot.safetensors | huggingface.co/Stick9190/qwen3vl_4b_int8_convrot | 5.37GB | models\text_encoders |
| 视频 VAE：minimax_h3_video_vae_int8_convrot.safetensors | huggingface.co/Kijai/MiniMax-H3-experimental | 3.17GB | models\vae |
| ClipProj：mmh3-4b-ClipProj-v3-mlp.safetensors | huggingface.co/NicoLab28/ClipProj-MiniMax-H3 | 0.50GB | models\clip_projections |
| 节点：ComfyUI-ClipProj（≥0.1.13）、ComfyUI-Spectrum-MiniMax-H3 | github.com/nicolab28/ComfyUI-ClipProj、github.com/xmarre/ComfyUI-Spectrum-MiniMax-H3 | 小 | custom_nodes |
| 工作流：workflows\MiniMax_H3_FL2V_8GB_VRAM.json | github.com/reventadirecta/MiniMax-H3-ComfyUI-8GB-VRAM | 小 | D:\aigc-film\ |
| SDXL：sd_xl_base_1.0.safetensors（出关键帧） | huggingface.co/stabilityai/stable-diffusion-xl-base-1.0 | 6.94GB | models\checkpoints |
| IndexTTS-2：代码 + checkpoints_2 | github.com/index-tts/index-tts、huggingface.co/IndexTeam/IndexTTS-2 | 约 6GB，以实际为准 | D:\aigc-film\index-tts |
| ffmpeg（没有才装） | gyan.dev 或 BtbN 的 Windows 构建 | 约 100MB | PATH |
| Qwen4 的 mmproj 视觉文件（没有、且 Max 想用自动审片才下） | huggingface.co/unsloth/Qwen4-35B-A3B-GGUF | 以实际为准 | 和 Qwen 模型同目录 |
不要下 H3 的音频 VAE 和 32B 文本编码器：16GB 内存装不下，这套工作流也不接音频。

## 阶段 1：剧本与镜头表（Qwen4，提示词 P1、P2、P3）
- 题材由 Max 定（他给一篇随笔，或者邯郸主题）。没定就停下问。
- P1 出剧本，存 01-script.md，交 Max 看。他认可再往下。
- P2 出镜头表，存 02-shots.json。用脚本校验：总时长 60–90 秒；frames 只能是 90、124、158；镜头数 10–14。不合格就重新调用 P2（新请求），最多 2 次，还不行告诉 Max。
- P3 逐镜调用（一镜一次新请求），把 sdxl_first、sdxl_last、h3_prompt 补进 02-shots.json。
- 关掉 Qwen。

## 阶段 2：页面文件（Max 批准后）
- 管理员 PowerShell 执行本文件末尾「命令：页面文件」，读回确认是 False / 16384 / 32768，再请 Max 同意重启。16GB 内存不加页面文件，加载模型时会报 os error 1455。

## 阶段 3：装 ComfyUI + H3（Max 批准后）
- 照 reventadirecta 仓库的 docs/INSTALLATION.md 和 docs/MODELS.md。启动：python main.py --lowvram --fp16-vae（不要加 --cpu-vae）。
- 导入 MiniMax_H3_FL2V_8GB_VRAM.json。核对：18 个节点；4 个加载器是上表的 4 个文件名；CLIP 类型 krea2。
- 必改：FL2V 节点的默认 608×352、124 帧改成 480×864、158 帧。步数 20、euler、simple 保持；SigmaShift 的 12.0 / 3.0 不要动；不要上 25 步（8GB 不稳）。
- 冒烟：随便两张 480×864 的图、步数 1，确认能出 MP4，记录耗时。
- 如果 UNETLoader 不认识 asym_w4a8_int8：先把 ComfyUI 更新到最新再试；还不行就停下问 Max。starsfriday 的专用加载器声明不支持 Windows，不要硬装。

## 阶段 4：关键帧（SDXL）
- 用 ComfyUI 自带的 SDXL 文生图模板：768×1344，30 步，CFG 6，dpmpp_2m + karras。
- 先出主角定妆图：用角色卡的英文外貌句出 8 张，拼成联系表交 Max 挑 1 张，存 refs\char_A.png（有第二个角色同样做）。
- 每镜首帧：用 sdxl_first 文生图；chain_from_prev 为 true 时，直接用上一镜尾帧当首帧，不另出。
- 每镜尾帧：用 ComfyUI 的 SDXL 图生图模板，以首帧为输入，denoise 0.45–0.6，提示词用 sdxl_last。这样两帧里的人物一致。
- 缩成 480×864（见本文件末尾「命令：关键帧缩放与联系表」），存 frames\shotNN_first.png、frames\shotNN_last.png。
- 有视觉的话用 P4 逐镜审首尾帧，不合格重出（每镜最多 3 次）。没有视觉就把所有关键帧拼成联系表，交 Max 过目。

## 阶段 5：跑镜头（H3）
- 每镜：载入首帧和尾帧，填 h3_prompt，帧数填该镜 frames，种子写回镜头表。
- 先只跑第 1 镜，记下耗时和内存峰值，报告 Max 预计总时长，再批量跑剩下的（可以放夜里）。
- 显存或内存不够时按顺序退：关掉浏览器等程序；帧数 158→124→90；还不行停下问。
- 输出存 clips\shotNN_takeK.mp4。每镜最多 3 次，在 log 里记下选了哪条、为什么。
- 有视觉的话，每条抽首、中、尾 3 帧，用 P4 审。

## 阶段 6：配音（IndexTTS-2）
- 参考声音由 Max 提供：单人干声 wav，5–15 秒，本人同意或有授权。没有就停下问。
- P5 把台词整理成 06-lines.json。逐句生成 audio\lineNN.wav（use_fp16=True；IndexTTS-2 用 use_emo_text=True 和 emo_text，不要加 use_qwen_emo）。
- 用 ffprobe 量每句真实时长，写回 06-lines.json。关掉 IndexTTS。

## 阶段 7：合成（ffmpeg）
- 每镜放大到 720×1280：先 720×1296 再裁成 720×1280（见本文件末尾「命令：放大、拼接、混音、字幕」），不要直接拉伸。
- 按镜头顺序拼接。按台词所在镜头的起点加 start_offset，把每句 wav 放上时间线，混成一条 voice.wav；可选配乐（Max 提供或无版权，音量 0.2）。
- 用脚本按真实时间生成 subs.srt（UTF-8，规则见 P6），时间不要让 Qwen 算。
- 最后一次编码时烧字幕，字体 Microsoft YaHei。片尾加 2 秒黑底白字：「本片由 AI 生成｜MiniMax H3 · SDXL · IndexTTS-2 · Qwen4」。
- 输出 final\film_720x1280.mp4。

## 阶段 8：交付核对
- ffprobe 读回：720×1280、24fps、60–90 秒、有音轨。
- 从头看一遍：字幕没有方框乱码，配音和画面对得上。
- log.md 末尾写总结：每阶段耗时、总耗时、卡住的地方、下次能省多少时间。
- 交给 Max：成片路径、log 路径、关键帧联系表。到此结束，不发布、不上传。

---

# P1 剧本

````text
你是短片编剧。根据下面的素材，写一部 60–90 秒的竖屏中文剧情短片剧本。

要求：
- 只有 1–2 个角色、1–3 个场景。AI 视频很难保持多人一致，人越少越稳。
- 每个画面只发生一件看得见的事（拿起、转身、推门、抬头），不写心理活动。
- 对白和旁白合计不超过 8 句，每句不超过 20 个字。
- 开头 10 秒内交代清楚这是谁、要做什么；中间一个转折；结尾一个落点。
- 写实电影感，除非素材明显更适合别的风格。
- 不出现真实品牌、名人或可识别的真实人物；画面里尽量不出现文字。

按这个格式输出：
1. 片名
2. 一句话故事
3. 角色卡：每个角色一句固定外貌，中文一句、英文一句（年龄、发型、一个显眼特征、一套衣服）。英文句以后每个镜头原样复用，例如：a woman in her thirties with a short black bob, a small mole under her left eye, and a dark wool coat
4. 场景卡：每个场景一句，中文一句、英文一句（地点、时间、光线、主色调）
5. 分场剧本：场次、画面、对白或旁白

素材：
（这里贴 Max 给的随笔或题材）
````

---

# P2 镜头表

````text
把下面的剧本拆成镜头表。只输出 JSON，必须符合给定的 schema。

规则：
- 10–14 个镜头，总时长 60–90 秒。
- frames 只能是 90（3.75 秒）、124（5.17 秒）或 158（6.58 秒）。有对白的镜头时长要够把台词说完：中文按每秒 4 个字算。
- 一个镜头只发生一件事、只有一次运镜。只有主体、地点、时间或视角真的变了才切新镜头；只是推近一点，留在同一镜头里。
- camera 写一句英文运镜，只能用这些词：push in、pull out、zoom in、zoom out、pan left、pan right、truck left、truck right、tilt up、tilt down、pedestal up、pedestal down、arc shot、tracking shot、static shot、shake slightly。幅度只写 small 或 large，速度只写 slow 或 fast，中等就不写。例：The camera pushes in with small amplitude at slow speed.
- chain_from_prev：这一镜是否紧接上一镜的动作，是的话会用上一镜的尾帧当这一镜的首帧。
- start_pose 和 end_pose 用英文写这一镜开头和结尾的画面：人物位置、姿势、朝向、景别。
- line_zh 是这一镜里要说的中文台词或旁白，没有就写空字符串。

JSON schema：
{
  "type": "object",
  "additionalProperties": false,
  "required": ["title", "characters", "scenes", "shots"],
  "properties": {
    "title": {"type": "string"},
    "characters": {"type": "array", "items": {"type": "object", "additionalProperties": false,
      "required": ["id", "anchor_en"], "properties": {"id": {"type": "string"}, "anchor_en": {"type": "string"}}}},
    "scenes": {"type": "array", "items": {"type": "object", "additionalProperties": false,
      "required": ["id", "scene_en"], "properties": {"id": {"type": "string"}, "scene_en": {"type": "string"}}}},
    "shots": {"type": "array", "minItems": 10, "maxItems": 14, "items": {"type": "object", "additionalProperties": false,
      "required": ["id", "scene", "characters", "frames", "size", "camera", "action_zh", "start_pose", "end_pose", "chain_from_prev", "line_zh", "speaker", "emotion_zh"],
      "properties": {
        "id": {"type": "integer"},
        "scene": {"type": "string"},
        "characters": {"type": "array", "items": {"type": "string"}},
        "frames": {"type": "integer", "enum": [90, 124, 158]},
        "size": {"type": "string", "enum": ["wide", "medium", "close-up", "extreme close-up"]},
        "camera": {"type": "string"},
        "action_zh": {"type": "string"},
        "start_pose": {"type": "string"},
        "end_pose": {"type": "string"},
        "chain_from_prev": {"type": "boolean"},
        "line_zh": {"type": "string"},
        "speaker": {"type": "string"},
        "emotion_zh": {"type": "string"}
      }}}
  }
}

剧本：
（这里贴 01-script.md 的全文）
````

---

# P3 单镜提示词

````text
你为一个镜头写三段英文提示词。只输出 JSON：{"sdxl_first": "...", "sdxl_last": "...", "h3_prompt": "..."}

输入（Agent 从 02-shots.json 填进来）：
- 角色外貌句（原样复用，不许改词）：{anchor_en}
- 场景句：{scene_en}
- 景别：{size}
- 开头画面：{start_pose}
- 结尾画面：{end_pose}
- 运镜：{camera}
- 动作（中文）：{action_zh}
- 秒数：{seconds}（90 帧写 3.75，124 帧写 5.17，158 帧写 6.58）

sdxl_first 和 sdxl_last（给 SDXL 出首帧和尾帧）：
- 英文短语，用逗号分隔，顺序是：景别，角色外貌句原文，姿势和动作，场景，光线，风格。
- 风格固定结尾：cinematic film still, 35mm, natural light, shallow depth of field, vertical composition
- sdxl_last 只改姿势和构图，其余和 sdxl_first 一字不差。

h3_prompt（给 MiniMax H3，首尾帧模式）。严格按下面的模板填，三个字段都要有：

How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from Shot 1) aligns with the {seconds}-second mark of the target video.

integrated_multimodal_description: [Shot 1] Live-action, cinematic, {anchor_en} begins in the position and framing established by Picture 1, {scene_en}. {camera} {一到两句写两帧之间发生的动作，具体到身体部位和道具}, ending in the pose, spacing, and framing established by Picture 2.

overall_soundscape: N/A

non_diegetic_music: N/A

规则：
- 全部写英文。不要写对白，不要写 <d> 标签。
- 不要写任何否定或「不要出现什么」。只写要出现的东西。
- 写两帧之间的运动过程，不要把两张图分别描述一遍。
- 运镜就用输入里的那一句，不要另加。
- 画面里不要出现文字。
````

---

# P4 审片

````text
你是短片审片员。给你一张图（或同一镜头的首、中、尾 3 帧），以及这一镜的镜头表条目。判断能不能用。只输出 JSON。

镜头表条目：
（这里贴这一镜的 JSON）

输出：
{
  "pass": true 或 false,
  "anchor_match": 1-5,     // 人物外貌是否符合外貌句：发型、显眼特征、衣服
  "action_match": 1-5,     // 动作和姿势是否符合 start_pose / end_pose
  "framing": 1-5,          // 景别和构图是否符合 size
  "artifacts": 1-5,        // 5 = 没有崩坏；手指、脸部扭曲、穿模、闪烁要扣分
  "issues": ["具体问题，一条一句"],
  "fix": "下次重出要怎么改，一句话，写成可以直接加进英文提示词的短语"
}

判定：四项都 ≥ 3 且 artifacts ≥ 4 才 pass。拿不准时判 false，并在 issues 里写明拿不准的地方。
````

---

# P5 配音清单

````text
把镜头表里的台词整理成配音清单。只输出 JSON 数组。

规则：
- 每个 line_zh 不为空的镜头出一条。
- text：改成口语，适合朗读；保留原意，每句不超过 20 字。数字写成汉字读法。
- emo_text：一句中文情绪描述，给 IndexTTS 用，例如「压低声音，带一点急」「平静，有点累」。
- emo_alpha：0.4–0.8。情绪越强越高，旁白用 0.4。
- start_offset：这句在本镜里从第几秒开始说，一般 0.3–0.8。
- speaker：角色 id，旁白写 narrator。

格式：
[{"id": 1, "shot": 3, "speaker": "A", "text": "...", "emo_text": "...", "emo_alpha": 0.6, "start_offset": 0.5}]

镜头表：
（这里贴 02-shots.json 的 shots 部分）
````

---

# P6 字幕规则

````text
字幕规则（给 Agent，不调 Qwen；时间用脚本算）：
- 每句台词一条字幕。开始 = 该镜在成片里的起点 + start_offset；结束 = 开始 + ffprobe 量出的这句 wav 时长 + 0.2 秒。
- 每行不超过 16 个中文字，超过就在标点处断成两行；去掉句末句号。
- 前后两条字幕至少隔 0.1 秒，不能重叠。
- 文件存 UTF-8（无 BOM）的 subs.srt；时间格式 00:00:01,500 --> 00:00:03,200。
- 烧字幕时指定字体 Microsoft YaHei，字号 14，底部留边 60，白字黑描边。
````

---

# 命令：页面文件

````text
# 管理员 PowerShell。改完必须重启才生效；重启前先问 Max。
$cs = Get-CimInstance Win32_ComputerSystem
Set-CimInstance -InputObject $cs -Property @{ AutomaticManagedPagefile = $false }

$pf = Get-CimInstance Win32_PageFileSetting -Filter "Name='C:\\pagefile.sys'"
if (-not $pf) {
  New-CimInstance -Namespace root/cimv2 -ClassName Win32_PageFileSetting -Property @{
    Name = 'C:\pagefile.sys'
    InitialSize = [uint32]16384
    MaximumSize = [uint32]32768
  }
} else {
  Set-CimInstance -InputObject $pf -Property @{ InitialSize = [uint32]16384; MaximumSize = [uint32]32768 }
}

# 读回：应为 False，以及 16384 / 32768
Get-CimInstance Win32_ComputerSystem | Select-Object AutomaticManagedPagefile
Get-CimInstance Win32_PageFileSetting | Select-Object Name, InitialSize, MaximumSize
# Max 同意后：shutdown /r /t 0
````

---

# 命令：节点与启动

````text
cd D:\aigc-film\ComfyUI\custom_nodes
git clone https://github.com/nicolab28/ComfyUI-ClipProj.git
git clone https://github.com/xmarre/ComfyUI-Spectrum-MiniMax-H3.git
cd ..
python main.py --lowvram --fp16-vae
# 浏览器打开 http://127.0.0.1:8188 ，导入 workflows\MiniMax_H3_FL2V_8GB_VRAM.json
# 必改：FL2V 节点 608×352 / 124 帧 → 480×864 / 158 帧
````

---

# 命令：关键帧缩放与联系表

````text
# 关键帧：SDXL 出的 768×1344 缩成 H3 要的 480×864（先等比缩放再居中裁切）
ffmpeg -y -i frames\raw\shot01_first.png -vf "scale=494:864:flags=lanczos,crop=480:864" frames\shot01_first.png

# 把一个文件夹的关键帧拼成联系表（4 列），给 Max 过目
ffmpeg -y -pattern_type sequence -i frames\shot%02d_first.png -vf "scale=240:432,tile=4x4:padding=8:color=white" frames\contact_sheet.png
````

---

# 命令：IndexTTS-2

````text
cd D:\aigc-film
git clone https://github.com/index-tts/index-tts.git
cd index-tts
pip install -U uv
uv sync --extra webui
uv tool install "huggingface-hub"
hf download IndexTeam/IndexTTS-2 --local-dir=checkpoints_2
uv run tools/gpu_check.py

# Python 调用（8GB 用 FP16；Windows 不装 DeepSpeed）
from indextts.infer_v2 import IndexTTS2
tts = IndexTTS2(cfg_path="checkpoints_2/config.yaml", model_dir="checkpoints_2",
                use_fp16=True, use_cuda_kernel=False, use_deepspeed=False)
tts.infer(spk_audio_prompt="refs/voice_A.wav", text="她把灯笼举高了一点。",
          output_path="audio/line01.wav", emo_alpha=0.6,
          use_emo_text=True, emo_text="压低声音，带一点急", use_random=False, verbose=True)
````

---

# 命令：放大、拼接、混音、字幕

````text
# 1. 每镜放大：480×864 → 720×1296 → 裁成 720×1280（不要直接拉伸）
ffmpeg -y -i clips\shot01.mp4 -vf "scale=720:1296:flags=lanczos,crop=720:1280,fps=24" -c:v libx264 -crf 18 -pix_fmt yuv420p -an up\shot01.mp4

# 2. 拼接：list.txt 每行一个 file 'up/shot01.mp4'
ffmpeg -y -f concat -safe 0 -i list.txt -c copy joined.mp4

# 3. 把一句台词放到第 12.5 秒（毫秒 12500），多句时每句一个 adelay，再 amix
ffmpeg -y -i audio\line01.wav -i audio\line02.wav -filter_complex "[0:a]adelay=12500|12500[a0];[1:a]adelay=21300|21300[a1];[a0][a1]amix=inputs=2:normalize=0[v]" -map "[v]" voice.wav

# 4. 配音 + 可选配乐（音量 0.2）
ffmpeg -y -i joined.mp4 -i voice.wav -i music.wav -filter_complex "[2:a]volume=0.2[m];[1:a][m]amix=inputs=2:duration=first:normalize=0[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -shortest mix.mp4

# 5. 最后一次编码烧中文字幕
ffmpeg -y -i mix.mp4 -vf "subtitles=subs.srt:charenc=UTF-8:force_style='FontName=Microsoft YaHei,FontSize=14,MarginV=60,Outline=1'" -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a copy final\film_720x1280.mp4

# 6. 读回核对
ffprobe -v error -show_entries stream=width,height,r_frame_rate,codec_type -show_entries format=duration -of compact final\film_720x1280.mp4
````

---

来源与网页版：https://maxxam.xyz/aigc/ （2026-12-11）
