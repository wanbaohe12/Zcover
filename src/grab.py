import requests, chardet, re, hashlib
from bs4 import BeautifulSoup
from urllib.parse import urljoin

class grab (object):
    def __init__(self, base, path, name):
        self.base = base
        self.name = name
        if isinstance(self.name, int):
            self.name = str(self.name)
        
        self.path = path
        self.folder = self.path / self.name
        
    def orin(self):
        on_re = requests.get(self.base)
        on_beau = BeautifulSoup(on_re.text, 'lxml')
        meta = on_beau.find("meta", {"http-equiv": "refresh"})
        re_str = r"URL\s*=\s*'(.*)'"
        if meta :
            on_url = meta['content']
            re_sear = re.search(re_str,on_url)
            re_url = re_sear.group(1)
            ul = urljoin(self.base, re_url)
            self.base =ul
            
        else:
            return self.base
        
    def html(self, url=None):
        if url == None :
            url = self.base
        req = requests.get(url)
        encode = chardet.detect(req.content)['encoding']
        req.encoding = encode
        
        beau = BeautifulSoup(req.text,'lxml')
        self.link = beau.find_all('link', rel="stylesheet")
        self.title = beau.find('h1').parent
        self.text = beau.find('p').parent
        self.father = beau.find('div',id="gsi-content")
        
        if not self.father == None:
            self.father.clear()
            self.father.append(self.title)
            self.father.append(self.text)
        
        req.close()
        
    def img (self, url=None):
        if not url == None :
            req = requests.get(url)
            beau = BeautifulSoup(req.text, 'lxml')
            req.close()
            text = beau.find('p').parent
        else :
            text = self.text
            url = self.base
            
        all_img = text.find_all('img')
        
        img_folder = self.folder / "img"
        img_folder.mkdir(parents=True, exist_ok=True)
        
        md5 = hashlib.md5()
        
        for img in all_img :
            img_url = urljoin(url, img['src'])
            photo_beau = requests.get(img_url)
            photo = photo_beau.content 

            md5.update(img['src'].encode('UTF-8'))    #md5中的对象由循环的次数的增加而累加
            photo_hash = md5.hexdigest()
            head = photo_beau.headers['Content-Type']
            dic = {
                "image/jpeg":".jpg",
                "image/png":".png",
                "image/gif":".gif",
                "image/webp":".webp"
            }
            vlo = dic.get(head,".txt")
            photo_name = photo_hash + vlo
            pt_path = img_folder / photo_name
            pt_path.write_bytes(photo)
            img["src"] = pt_path
                
    def css(self,url=None):
        if not url == None :
            req = requests.get(url)
            beau = BeautifulSoup(req.text,'lxml')
            req.close()
            all_link = beau.find_all('link', rel="stylesheet")
            
        else:
            url = self.base
            all_link = self.link
        
        md5 = hashlib.md5()
        
        css_folder = self.folder / "css"
        css_folder.mkdir(parents=True, exist_ok=True)
        
        for link in all_link :
            css_url = urljoin(url, link["href"])
            css = requests.get(css_url)
            css_text = css.text
            
            md5.update(css_url.encode('UTF-8'))
            css_hash = md5.hexdigest() 
            css_name = css_hash + ".css"
            css_path = css_folder / css_name
            css_path.write_text(css_text, encoding = "UTF-8")
            
            link["href"] = css_path
    
    def save(self):
        link = ""
        
        for li in self.link :
            link += li.prettify()
        
        if self.father == None :
            html_text = f"<head>{link}</head>\n{self.title}\n{self.text}"
        else :
            html_text = f"<head>{link}</head>\n{self.father}"
        
        self.folder.mkdir(parents=True, exist_ok=True)
        
        html_name = self.name + '.html'
        html = self.folder / html_name
        html.write_text(html_text, encoding ="UTF-8")