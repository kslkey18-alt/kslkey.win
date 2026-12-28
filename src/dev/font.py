# 需要 fonttools 和 brotli；字体是安卓自带的思源宋体，别的电脑上改成自己的路径
from fontTools import subset
from fontTools.ttLib import TTFont
import os
# 衬线字只用在三处：推钥匙那句、大标题
t='把钥匙推进去早，欢迎你来。我是 kslkey.win404这扇门后没有东西回'
f=TTFont('/system/fonts/NotoSerifCJK-Regular.ttc',fontNumber=2)
o=subset.Options();o.flavor='woff2';o.layout_features=['kern','vert','locl'];o.name_IDs=[0,1,2,13,14];o.notdef_outline=True;o.hinting=False;o.desubroutinize=True
s=subset.Subsetter(o);s.populate(text=t);s.subset(f);f.flavor='woff2';f.save('font/kw.woff2');print(os.path.getsize('font/kw.woff2'),'字节',len(f.getGlyphOrder()),'个字形')
