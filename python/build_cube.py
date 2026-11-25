import pandas as pd, numpy as np, json, sys
D=sys.argv[1]
o=pd.read_csv(f'{D}/olist_orders_dataset.csv',parse_dates=['order_purchase_timestamp','order_delivered_customer_date','order_estimated_delivery_date'])
r=pd.read_csv(f'{D}/olist_order_reviews_dataset.csv',parse_dates=['review_answer_timestamp'])
c=pd.read_csv(f'{D}/olist_customers_dataset.csv')
it=pd.read_csv(f'{D}/olist_order_items_dataset.csv');p=pd.read_csv(f'{D}/olist_products_dataset.csv')
tr=pd.read_csv(f'{D}/product_category_name_translation.csv');tr.columns=['product_category_name','cat']
d=o[o.order_status=='delivered'].dropna(subset=['order_delivered_customer_date'])
r=r.sort_values('review_answer_timestamp').drop_duplicates('order_id',keep='last')
d=d.merge(r[['order_id','review_score']],on='order_id').merge(c[['customer_id','customer_state']],on='customer_id')
first=it[it.order_item_id==1].merge(p[['product_id','product_category_name']],on='product_id').merge(tr,on='product_category_name',how='left')
d=d.merge(first[['order_id','cat']],on='order_id',how='left')
td=d.order_delivered_customer_date-d.order_estimated_delivery_date
d['delay']=np.ceil(td.dt.total_seconds()/86400).astype(int)
d.loc[~(td>pd.Timedelta(0)),'delay']=np.minimum(d.loc[~(td>pd.Timedelta(0)),'delay'],0)
d['dc']=d.delay.clip(-14,21)
d['m']=d.order_purchase_timestamp.dt.strftime('%Y-%m')
topc=d.cat.value_counts().head(15).index.tolist()
d['cg']=d.cat.where(d.cat.isin(topc),'other')
months=sorted(d.m.unique());states=sorted(d.customer_state.unique());cats=topc+['other'];days=list(range(-14,22))
mi={m:i for i,m in enumerate(months)};si={s:i for i,s in enumerate(states)};ci={x:i for i,x in enumerate(cats)}
g=d.groupby(['m','customer_state','cg','dc','review_score']).size().unstack(fill_value=0)
rows=[]
for (m,s,cg,dc),v in g.iterrows():
  rows.append([mi[m],si[s],ci[cg],int(dc)+14]+[int(v.get(k,0)) for k in [1,2,3,4,5]])
print(len(rows), d.shape, (d.delay>0).mean())
reg={'North':'AC AP AM PA RO RR TO','Northeast':'AL BA CE MA PB PE PI RN SE','Centre-West':'DF GO MT MS','Southeast':'ES MG RJ SP','South':'PR RS SC'}
out=dict(months=months,states=states,cats=cats,regions={k:v.split() for k,v in reg.items()},rows=rows)
json.dump(out,open(sys.argv[2],'w'),separators=(',',':'))
