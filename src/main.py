import argparse

from grab import grab

if __name__ == '__main__' :
    parser = argparse.ArgumentParser()
    parser.add_argument('url')
    args = parser.parse_args()
    grab(args.url)