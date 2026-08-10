#一个能够将网页的内容抓取到手机阅读器，而方便阅读的小程序
 
技术栈

前端 fletq 全套UI渲染
后端

爬取请求：request
编码识别：charset-normalizer
处理网页内链接路径：urllib.parse
（待选）反爬：fake-useragent  异步：aiohttp httpx asyncio
分离正文：trafilatura
解析目录 ：beautifulsoup4+lxml
处理图片：pillow
（待选）Html转Makedown：html2text  makedown解析：mistune
本地储存文档数据：SQLAlchemy SQLite FTS5
数据模型约束：pydantic
日志：logging

————————————————————————————————————————————————————————————————

目标
将学习文档抓取到本地保存，就像一本电子书一样，闲杂时间可以掏出来看。

————————————————————————————————————————————————————————————————

1.抓取网页的HTML文件（这应当包含了主要内容）
2.将那些图片资源复原
3.手机本地化储存，阅读资源管理器（一本本书那样的）

开发三步走

阶段一（后端）：
做出能用的爬虫程序，爬取并处理资源
解析网页正文，配图，目录栏，章节

阶段二（前端）：
将后端程序接入前端gui界面

阶段三：
本地化存储
前端显示优化
打包成apk

迭代调优
