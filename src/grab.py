import requests, chardet, re, hashlib
from pathlib import Path
from bs4 import BeautifulSoup
from urllib.parse import urljoin

# BASE_URL = "https://liaoxuefeng.com/books/python/introduction/index.html"
FILE_PATH = Path(__file__).parent / ".." / 'date'

def photo_type (ty):
    dic = {
        "image/jpeg":".jpg",
        "image/png":".png",
        "image/gif":".gif",
        "image/webp":".webp"
    }
    return dic.get(ty, ".bin")

def grab(url) :
    req = requests.get(url)
    encode = chardet.detect(req.content)['encoding']
    req.encoding = encode

    beau = BeautifulSoup(req.text,'lxml')
    Title = beau.find('h1')
    text = beau.find('p').parent 
    all_img = text.find_all('img')

    mat = r"http.*"
    md5 = hashlib.md5()

    for img in all_img :
        img_url = urljoin(url, img['src'])
        photo_beau = requests.get(img_url)
        photo = photo_beau.content
        if not re.match(mat, img_url):
            im_path = FILE_PATH / img['src']
            im_path.write_bytes(photo)
        else :
            md5.update(img['src'].encode('UTF-8'))
            photo_hash = md5.hexdigest()
            head = photo_beau.headers['Content-Type']
            vlo = photo_type(head)
            photo_name = photo_hash + vlo
            pt_path = FILE_PATH / photo_name
            pt_path.write_bytes(photo)
            img["src"] = pt_path
        
    html =f"{Title}{text}"

    FILE_PATH.mkdir(parents=True, exist_ok=True)
    test_html = FILE_PATH / 'test.html'
    test_html.write_text(html ,encoding="UTF-8")

    req.close()
    
def orin (base):
    on_re = requests.get(base)
    on_beau = BeautifulSoup(on_re.text,'lxml')
    meta = on_beau.find("meta", {"http-equiv": "refresh"})
    re_str = r"URL\s*=\s*'(.*)'"
    if meta :
        on_url = meta['content']
        re_sear = re.search(re_str,on_url)
        re_url = re_sear.group(1)
        ul = urljoin(base, re_url)
        print(ul)
        grab(ul)
        
    else:
        grab(base)
        
