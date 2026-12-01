"""Local range-capable HTTP server mirroring static-host media delivery."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os,re,shutil
class Handler(SimpleHTTPRequestHandler):
    def send_head(self):
        self.byte_range=None
        path=self.translate_path(self.path)
        if not os.path.isfile(path) or not self.headers.get('Range'):
            return super().send_head()
        f=open(path,'rb')
        size=os.fstat(f.fileno()).st_size
        match=re.fullmatch(r'bytes=(\d*)-(\d*)',self.headers['Range'].strip())
        if not match or not any(match.groups()):
            f.close();self.send_error(416);return None
        a,b=match.groups()
        start=int(a) if a else max(0,size-int(b))
        end=min(size-1,int(b)) if a and b else size-1
        if start>=size or end<start:
            f.close();self.send_response(416);self.send_header('Content-Range',f'bytes */{size}');self.end_headers();return None
        self.byte_range=(start,end)
        self.send_response(206)
        self.send_header('Content-Type',self.guess_type(path))
        self.send_header('Accept-Ranges','bytes')
        self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
        self.send_header('Content-Length',str(end-start+1))
        self.end_headers()
        return f
    def copyfile(self,source,output):
        if self.byte_range is None:
            return shutil.copyfileobj(source,output)
        start,end=self.byte_range
        source.seek(start);remaining=end-start+1
        while remaining:
            chunk=source.read(min(65536,remaining))
            if not chunk:break
            try:output.write(chunk)
            except (BrokenPipeError,ConnectionResetError):break
            remaining-=len(chunk)
if __name__=='__main__':
    ThreadingHTTPServer(('127.0.0.1',8080),Handler).serve_forever()
