"""Refine existing traced silhouettes without replacing character artwork."""
import cv2
import numpy as np
from PIL import Image, ImageDraw
def refine(im, prior, kind):
    rgb=np.array(im.convert('RGB'))
    rough=np.asarray(prior)>120
    u=rough.astype(np.uint8)
    def morph(radius,op):
        return op(u,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(radius*2+1,radius*2+1)))>0
    # The trace is an initialization, not the final edge. Search both sides of it.
    core=morph(9 if kind=='patapim' else 6,cv2.erode)
    outer=morph(7,cv2.dilate)
    labels=np.full(u.shape,cv2.GC_BGD,np.uint8)
    labels[outer]=cv2.GC_PR_BGD
    labels[rough]=cv2.GC_PR_FGD
    labels[core]=cv2.GC_FGD
    seeds=Image.new('L',im.size)
    draw=ImageDraw.Draw(seeds)
    if kind=='patapim':
        # Sky between nose/shoulder and the two tree legs. Keep the root edges.
        draw.polygon([(273,185),(281,185),(285,176),(292,177),(292,204),(284,228),(271,226),(265,202)],fill=255)
        draw.polygon([(163,250),(173,238),(185,234),(190,245),(183,258),(176,274),(174,291),(169,307),(161,299),(159,278)],fill=255)
        rr,gg,bb=rgb.astype(np.int16).transpose(2,0,1)
        # Pale mint/cyan sky, including narrow bright halos inside the rough trace.
        # The foliage is green/yellow rather than cyan, and the face/feet are warm.
        sky=(gg>145)&(bb>125)&(gg-rr>8)&(bb-rr>7)
        labels[sky&outer]=cv2.GC_BGD
    else:
        # True gaps around the three shoes. Avoid changing the blue/white sneakers.
        draw.polygon([(195,309),(209,309),(231,322),(244,337),(225,350),(211,363),(204,357),(201,338)],fill=255)
        draw.polygon([(299,312),(311,314),(322,311),(329,315),(324,326),(315,338),(307,334)],fill=255)
        draw.polygon([(202,383),(212,370),(222,363),(230,358),(233,361),(219,375),(209,385)],fill=255)
    labels[np.asarray(seeds)>0]=cv2.GC_BGD
    cv2.setRNGSeed(67)
    cv2.grabCut(cv2.cvtColor(rgb,cv2.COLOR_RGB2BGR),labels,None,np.zeros((1,65),np.float64),np.zeros((1,65),np.float64),5,cv2.GC_INIT_WITH_MASK)
    fg=((labels==cv2.GC_FGD)|(labels==cv2.GC_PR_FGD)).astype(np.uint8)
    # Keep connected character, discard any little disconnected beach/sky islands.
    n,cc,stats,_=cv2.connectedComponentsWithStats(fg,8)
    if n>1: fg=(cc==1+int(np.argmax(stats[1:,cv2.CC_STAT_AREA]))).astype(np.uint8)
    # Remove a one-pixel fringe; subpixel alpha retains natural antialiased contours.
    inside=cv2.distanceTransform(fg,cv2.DIST_L2,5)
    alpha=np.clip((inside-.85)*.95,0,1)
    alpha=cv2.GaussianBlur(alpha,(3,3),.38)
    alpha[fg==0]=0
    alpha[alpha<.025]=0
    # Edge colour decontamination: replace translucent fringe RGB by the nearest
    # opaque interior colour. This prevents white/cyan matte on the new beach.
    solid=(alpha>.94).astype(np.uint8)
    if solid.any():
        _,nearest=cv2.distanceTransformWithLabels(1-solid,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
        colors=np.zeros((int(nearest.max())+1,3),np.uint8)
        colors[nearest[solid>0]]=rgb[solid>0]
        fringe=(alpha>0)&(alpha<.94)
        rgb[fringe]=colors[nearest[fringe]]
    assert np.count_nonzero(alpha>.5)>np.count_nonzero(rough)*.55,'over-trimmed '+kind
    assert np.count_nonzero(alpha>.5)<np.count_nonzero(rough)*1.10,'background leak '+kind
    return Image.fromarray(rgb),Image.fromarray(np.uint8(np.round(alpha*255)))
