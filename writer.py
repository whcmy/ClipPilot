"""Local Qwen subtitle rewriting. Greedy ONNX decoder adapted from whcmy/QualityRAG."""
from functools import lru_cache
from pathlib import Path
import numpy as np

@lru_cache(1)
def decoder():
    import onnxruntime as ort
    from tokenizers import Tokenizer
    root=Path(__file__).parent/'models'
    opt=ort.SessionOptions()
    opt.intra_op_num_threads=4
    opt.add_session_config_entry('session.intra_op.allow_spinning','0')
    return ort.InferenceSession(str(root/'qwen.onnx'),opt,providers=['CPUExecutionProvider']),Tokenizer.from_file(str(root/'qtoken.json'))

def generate(source,style,tone):
    model,tok=decoder()
    clean=source.replace('<|','').replace('|>','')
    if style=='summary':
        prompt=('<|im_start|>system\\nSummarize the story in plain English. Use only facts from the subtitles.<|im_end|>\\n'
                '<|im_start|>user\\n'+clean+'<|im_end|>\\n<|im_start|>assistant\\n')
        max_tokens=88
    else:
        example={'suspense':'Then, the doors slam shut.','recap':'The doors suddenly close.','fast':'Boom! The doors shut!'}[style]
        prompt=('<|im_start|>system\\nParaphrase each line in English. Style: '+style+', '+tone+'. Keep it short and faithful.<|im_end|>\\n'
                '<|im_start|>user\\nThe doors close with a bang.<|im_end|>\\n<|im_start|>assistant\\n'+example+'<|im_end|>\\n'
                '<|im_start|>user\\n'+clean+'<|im_end|>\\n<|im_start|>assistant\\n')
        max_tokens=32
    sequence=tok.encode(prompt,add_special_tokens=False).ids
    cache={}
    names={i.name for i in model.get_inputs()}
    for i in model.get_inputs():
        if i.name.startswith('past_key_values.'):
            cache[i.name]=np.zeros((1,2,0,64),dtype=np.float32)
    outputs=[x.name for x in model.get_outputs()]
    end={tok.token_to_id(t) for t in ['<|im_end|>','<|endoftext|>','<|im_start|>']}
    generated=[]
    for _ in range(max_tokens):
        count=len(sequence)
        step=[sequence[-1]] if generated and cache else sequence
        data={'input_ids':np.array([step],dtype='int64'),
              'attention_mask':np.ones((1,count),dtype='int64'),
              'position_ids':np.arange(count-len(step),count,dtype='int64')[None,:]}
        data.update(cache)
        values=dict(zip(outputs,model.run(None,{k:data[k] for k in names})))
        next_id=int(values['logits'][0,-1].argmax())
        if next_id in end:break
        generated.append(next_id);sequence.append(next_id)
        for key in cache:cache[key]=values[key.replace('past_key_values.','present.')]
    return tok.decode(generated,skip_special_tokens=True).strip()
