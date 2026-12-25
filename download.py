"""Optional local inference, pinned ONNX model."""
from huggingface_hub import hf_hub_download
from pathlib import Path
import hashlib
import shutil

ROOT = Path(__file__).parent / 'models'
ROOT.mkdir(exist_ok=True)
for src, dest, digest in [
    ('tokenizer.json', 'qtoken.json', 'a8506e7111b80c6d8635951a02eab0f4e1a8e4e5772da83846579e97b16f61bf'),
    ('onnx/model_quantized.onnx', 'qwen.onnx', '41834041ab1b29eff9fc592f1a29a1844133aea35832ea9fa91682be13016100')
]:
    path = hf_hub_download('onnx-community/Qwen2.5-0.5B-Instruct', src,
                           revision='22942cb7d7ba4cc81bb4673549ca4d4614469b5e')
    with open(path,'rb') as f:
        if hashlib.file_digest(f,'sha256').hexdigest() != digest:
            raise ValueError(src)
    shutil.copyfile(path, ROOT / dest)
    print(dest, flush=True)
