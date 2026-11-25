import pandas as pd, numpy as np, json, sys
D=sys.argv[1]
o=pd.read_csv(f'{D}/olist_orders_dataset.csv',parse_dates=['order_purchase_timestamp','order_delivered_customer_date','order_estimated_delivery_date'])
r=pd.read_csv(f'{D}/olist_order_reviews_dataset.csv',parse_dates=['review_answer_timestamp'])
c=pd.read_csv(f'{D}/olist_customers_dataset.csv')
it=pd.read_csv(f'{D}/olist_order_items_dataset.csv');p=pd.read_csv(f'{D}/olist_products_dataset.csv')
tr=pd.read_csv(f'{D}/product_category_name_translation.csv');tr.columns=['product_category_name','cat']
out={}
out['funnel']=[len(o)]
d=o[o.order_status=='delivered'];out['funnel'].append(len(d))
d=d.dropna(subset=['order_delivered_customer_date']);out['funnel'].append(len(d))
r=r.sort_values('review_answer_timestamp').drop_duplicates('order_id',keep='last')
d=d.merge(r[['order_id','review_score']],on='order_id');out['funnel'].append(len(d))
td=(d.order_delivered_customer_date-d.order_estimated_delivery_date)
d['late']=td>pd.Timedelta(0)
d['delay']=np.ceil(td.dt.total_seconds()/86400).astype(int)
print(out, d.late.mean(), d.late.sum(), d.groupby('late').review_score.mean())
low=d[d.review_score<=2];print('share low from late',low.late.mean())
bins=[-999,0,3,7,14,999];labs=['On time','1–3 days','4–7 days','8–14 days','15+ days']
d['band']=pd.cut(d.delay,bins,labels=labs)
st=d.groupby('band',observed=True).review_score.value_counts(normalize=True).unstack()*100
cnt=d.groupby('band',observed=True).agg(n=('review_score','size'),avg=('review_score','mean'))
print(st.round(1));print(cnt)
out['stack']=[{'band':b,'n':int(cnt.loc[b,'n']),'avg':round(cnt.loc[b,'avg'],2),'pct':[round(st.loc[b,k],1) for k in [1,2,3,4,5]]} for b in labs]
# cliff
dd=d.copy();dd['dc']=dd.delay.clip(-14,21)
g=dd.groupby('dc').review_score.agg(['mean','std','size'])
g['ci']=1.96*g['std']/np.sqrt(g['size'])
out['cliff']=[{'d':int(k),'avg':round(v['mean'],2),'ci':round(v['ci'],2),'n':int(v['size'])} for k,v in g.iterrows()]
print(g.round(2).to_string())
# monthly
d['m']=d.order_purchase_timestamp.dt.to_period('M')
mm=d.groupby('m').agg(n=('late','size'),late=('late','mean'),avg=('review_score','mean'))
mm=mm[mm.n>=700]
out['monthly']=[{'m':str(k),'n':int(v.n),'late':round(v.late*100,1),'avg':round(v.avg,2)} for k,v in mm.iterrows()]
print(mm.round(3).to_string())
# region
d=d.merge(c[['customer_id','customer_state']],on='customer_id')
reg={'North':'AC AP AM PA RO RR TO','Northeast':'AL BA CE MA PB PE PI RN SE','Centre-West':'DF GO MT MS','Southeast':'ES MG RJ SP','South':'PR RS SC'}
s2r={s:k for k,v in reg.items() for s in v.split()};d['region']=d.customer_state.map(s2r)
print(d.groupby('region').late.mean())
out['region']={k:round(v*100,1) for k,v in d.groupby('region').late.mean().items()}
hm=d[d.m.isin(mm.index)].groupby(['region','m']).agg(n=('late','size'),late=('late','mean'))
out['heat']=[{'r':a,'m':str(b),'n':int(v.n),'late':round(v.late*100,1)} for (a,b),v in hm.iterrows()]
sg=d.groupby('customer_state').agg(n=('late','size'),late=('late','mean'),lateN=('late','sum'),avg=('review_score','mean'))
out['states']=[{'s':k,'n':int(v.n),'late':round(v.late*100,1),'lateN':int(v.lateN),'avg':round(v.avg,2),'region':s2r[k]} for k,v in sg.iterrows()]
print(sg.sort_values('late',ascending=False).round(3).to_string())
# categories
first=it[it.order_item_id==1].merge(p[['product_id','product_category_name']],on='product_id').merge(tr,on='product_category_name',how='left')
d=d.merge(first[['order_id','cat']],on='order_id',how='left')
cg=d.groupby('cat').agg(n=('late','size'),late=('late','mean'),avg=('review_score','mean'));cg=cg[cg.n>=1000]
out['cats']=[{'c':k,'n':int(v.n),'late':round(v.late*100,2),'avg':round(v.avg,3)} for k,v in cg.iterrows()]
out['overall']={'late':round(d.late.mean()*100,2),'avg':round(d.review_score.mean(),3)}
print(cg.sort_values('late').round(3).to_string())
# hexbin source: promised vs actual days
d['prom']=(d.order_estimated_delivery_date.dt.normalize()-d.order_purchase_timestamp.dt.normalize()).dt.days
d['act']=(d.order_delivered_customer_date.dt.normalize()-d.order_purchase_timestamp.dt.normalize()).dt.days
h=d[(d.prom.between(5,45))&(d.act.between(0,45))]
h['pb']=(h.prom//3)*3;h['ab']=(h.act//3)*3
hg=h.groupby(['pb','ab']).review_score.agg(['mean','size']);hg=hg[hg['size']>=15]
out['grid']=[{'p':int(a),'a':int(b),'avg':round(v['mean'],2),'n':int(v['size'])} for (a,b),v in hg.iterrows()]
json.dump(out,open(sys.argv[2],'w'))
