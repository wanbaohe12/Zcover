import requests, chardet, re, hashlib
from bs4 import BeautifulSoup
from urllib.parse import urljoin
from dispose import LLM_extract
# from jinja2 import Environment, FileSystemLoader

class grab (object):
    def __init__(self, base, path, name):
        self.base_url = base
        self.name = name
        if isinstance(self.name, int):
            self.name = str(self.name)
        
        self.path = path
        self.folder = self.path / 'date' / self.name
        
        self.link = None
        self.java = None
        
    def orin(self):
        on_re = requests.get(self.base_url)
        on_beau = BeautifulSoup(on_re.text, 'lxml')
        meta = on_beau.find("meta", {"http-equiv": "refresh"})
        re_str = r"URL\s*=\s*'(.*)'"
        if meta :
            on_url = meta['content']
            re_sear = re.search(re_str,on_url)
            re_url = re_sear.group(1)
            ul = urljoin(self.base_url, re_url)
            self.url =ul
            print("重定向成功")
            
        else:
            self.url = self.base_url
            print("无重定向，默认原网址")
        
    def html(self, url=None):
        if url == None :
            url = self.url
        req = requests.get(url)
        encode = chardet.detect(req.content)['encoding']
        req.encoding = encode
        
        # self.beau = BeautifulSoup(req.text,'lxml')
        # body = self.beau.find('body')
        # body_str = str(body)
        self.text = LLM_extract(req.text)        
        
        req.close()
        
        self.folder.mkdir(parents=True, exist_ok=True)
        
        html_name = self.name + '.md'
        html = self.folder / html_name
        html.write_text(self.text, encoding ="UTF-8")
        print(f"模型解析完毕，保存在{html}")
        
    def img (self, url=None):
        if url is not None :
            req = requests.get(url)
            beau = BeautifulSoup(req.text, 'lxml')
            req.close()
            body = beau.find('body')
        else :
            body = self.text
            url = self.base_url
            
        dic = {
            "image/jpeg":".jpg",
            "image/png":".png",
            "image/gif":".gif",
            "image/webp":".webp"
        }
        
        all_img = body.find_all('img')
        
        img_folder = self.folder / "img"
        img_folder.mkdir(parents=True, exist_ok=True)
        
        md5 = hashlib.md5()
        
        for img in all_img :
            img_url = urljoin(url, img['src'])
            photo = requests.get(img_url)

            md5.update(img_url.encode("UTF-8"))
            photo_hash = md5.hexdigest()
            head = photo.headers['Content-Type']
            
            vlo = dic.get(head)
            if vlo == None:
                continue
            photo_name = photo_hash + vlo
            pt_path = img_folder / photo_name
            pt_path.write_bytes(photo.content)
            
            
    def css(self,url=None):
        self.link = self.beau.find_all('link', rel="stylesheet")
        if url is not None :
            req = requests.get(url)
            beau = BeautifulSoup(req.text,'lxml')
            req.close()
            all_link = beau.find_all('link', rel="stylesheet")
            
        else:
            url = self.base_url
            all_link = self.link
        
        md5 = hashlib.md5()
        
        css_folder = self.folder / "css"
        css_folder.mkdir(parents=True, exist_ok=True)
        
        for link in all_link :
            css_url = urljoin(url, link["href"])
            css = requests.get(css_url)
            
            md5.update(css_url.encode("utf-8"))
            css_hash = md5.hexdigest() 
            css_name = css_hash + ".css"
            css_path = css_folder / css_name
            css_path.write_text(css.text, encoding = "UTF-8")
            
            
    def js (self, url=None):
        self.java = self.beau.find_all('script', src=re.compile(r'.*'))
        if not url == None:
            req = requests.get(url)
            beau = BeautifulSoup(req, 'lxml')
            req.close()
            all_js = beau.find_all('script', src=re.compile(r'.*'))   
        else :
            url = self.base_url
            all_js = self.java
        
        js_folder = self.folder / 'javascript'
        js_folder.mkdir(parents=True, exist_ok=True)
        
        md5 = hashlib.md5()
        
        for js in all_js :
            js_url = urljoin(url, js['src'])
            js_req = requests.get(js_url)
            
            md5.update(js_url.encode("UTF-8"))
            js_hash = md5.hexdigest()
            js_name = js_hash + ".js"
            js_path = js_folder / js_name
            js_path.write_text(js_req.text, encoding = "UTF-8")
        
            
