import argparse
from grab import grab
from pathlib import Path

FILE_PATH = Path(__file__).parent / ".." 

date = FILE_PATH / 'date'
dir_ls = date.iterdir()
dir_num = sum(1 for x in dir_ls)

if __name__ == '__main__' :
    
    parser = argparse.ArgumentParser()
    parser.add_argument('url')
    parser.add_argument('--path', '-p', default=FILE_PATH)
    parser.add_argument('--name', '-n', default=dir_num)
    args = parser.parse_args()
    
    gr = grab(args.url, args.path, args.name)
    gr.orin()
    gr.html()
    # gr.img()
    # gr.css()
    # gr.js()