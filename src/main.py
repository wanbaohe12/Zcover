import argparse
from grab import grab
from pathlib import Path
from itertools import count

FILE_PATH = Path(__file__).parent / ".." / 'date'

num = count(0)

if __name__ == '__main__' :
    
    parser = argparse.ArgumentParser()
    parser.add_argument('url')
    parser.add_argument('--path', '-p', default=FILE_PATH)
    parser.add_argument('-n', '--name', default=next(num))
    args = parser.parse_args()
    
    gr = grab(args.url, args.path, args.name)
    gr.orin()
    gr.html()
    gr.img()
    gr.css()
    gr.save()