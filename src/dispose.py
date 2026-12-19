"""
计划为一个正文提取引擎
"""
from dotenv import load_dotenv
load_dotenv()
from transformers import AutoTokenizer, AutoModelForCausalLM
import re

# Patterns
SCRIPT_PATTERN = r"<[ ]*script.*?\/[ ]*script[ ]*>" #JavaScript
STYLE_PATTERN = r"<[ ]*style.*?\/[ ]*style[ ]*>" #CSS
META_PATTERN = r"<[ ]*meta.*?>"
COMMENT_PATTERN = r"<[ ]*!--.*?--[ ]*>"
LINK_PATTERN = r"<[ ]*link.*?>"
BASE64_IMG_PATTERN = r'<img[^>]+src="data:image/[^;]+;base64,[^"]+"[^>]*>'
SVG_PATTERN = r"(<svg[^>]*>)(.*?)(<\/svg>)"
IFRAME_PATTERN = r"<[ ]*iframe.*?\/[ ]*iframe[ ]*>"


def replace_svg(html: str, new_content: str = "this is a placeholder") -> str:
    return re.sub(
        SVG_PATTERN,
        lambda match: f"{match.group(1)}{new_content}{match.group(3)}",
        html,
        flags=re.DOTALL,
    )


def replace_base64_images(html: str, new_image_src: str = "#") -> str:
    return re.sub(BASE64_IMG_PATTERN, f'<img src="{new_image_src}"/>', html)


def clean_html(html: str, clean_svg: bool = False, clean_base64: bool = False):
    html = re.sub(
        SCRIPT_PATTERN, "", html, flags=re.IGNORECASE | re.MULTILINE | re.DOTALL
    )
    html = re.sub(
        STYLE_PATTERN, "", html, flags=re.IGNORECASE | re.MULTILINE | re.DOTALL
    )
    html = re.sub(
        META_PATTERN, "", html, flags=re.IGNORECASE | re.MULTILINE | re.DOTALL
    )
    html = re.sub(
        COMMENT_PATTERN, "", html, flags=re.IGNORECASE | re.MULTILINE | re.DOTALL
    )
    html = re.sub(
        LINK_PATTERN, "", html, flags=re.IGNORECASE | re.MULTILINE | re.DOTALL
    )
    html = re.sub(
        IFRAME_PATTERN, "", html, flags=re.IGNORECASE | re.MULTILINE | re.DOTALL
    )

    if clean_svg:
        html = replace_svg(html)
    if clean_base64:
        html = replace_base64_images(html)
    return html



device = "cuda"
checkpoint = "jinaai/ReaderLM-v2"
tokenizer = AutoTokenizer.from_pretrained(checkpoint)
model = AutoModelForCausalLM.from_pretrained(checkpoint, attn_implementation="kernels-community/flash-attn2").to(device)

def LLM_extract(text, tokenizer=tokenizer, instruction=None, schema=None):
    clean_text = clean_html(text)
    
    if not instruction :
        instruction = "Extract the main content from the given HTML and convert it to Markdown format"
    if schema :
        instruction = "Extract the specified information from a list of news threads and present it structured JSON format"
        prompt = f"{instruction}\n ```html\n{clean_text}\n```\nThe JSON schema is as follows:```json\n{schema}\n```"
    else :
        prompt = f"{instruction}\n```html\n{clean_text}\n```"
        
    messages = [
        {
            "role" : "user",
            "content" : prompt
        }
    ]
    
    input_prompt = tokenizer.apply_chat_template(
        messages, tokenize=False, add_generation_prompt=True
    )
    
    inputs = tokenizer.encode(input_prompt, return_tensors="pt").to(device)
    outputs = model.generate(inputs, max_new_tokens=128000, do_sample=False, repetition_penalty=1.08)
    llm_re = outputs[0][inputs.shape[1]+3:-4]
    return tokenizer.decode(llm_re)