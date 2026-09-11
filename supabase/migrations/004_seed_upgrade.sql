-- demo data for the upgraded modules
insert into public.branches (id, code, name, is_mobile) values
  ('f0000000-0000-4000-8000-000000000001','BR-SNH','الفرع الرئيسي – صنعاء', false),
  ('f0000000-0000-4000-8000-000000000002','BR-ADN','فرع عدن', false),
  ('f0000000-0000-4000-8000-000000000003','BR-MBL','الفرع المتنقل – الحديدة', true)
on conflict (code) do nothing;

update public.accounts set branch_id='f0000000-0000-4000-8000-000000000001' where branch_id is null;
update public.financings set branch_id='f0000000-0000-4000-8000-000000000001' where branch_id is null;

insert into public.sukuk (id, name, name_en, unit_price, units, subscribed, return_rate, status, notes) values
  ('f1000000-0000-4000-8000-000000000001','الصكوك الاجتماعية – الإصدار الأول','Social Sukuk I', 100000, 10000, 9600, 5, 'open','عائد سنوي يوزع على حاملي الصكوك من عوائد الأصول الوقفية'),
  ('f1000000-0000-4000-8000-000000000002','صكوك المياه والطاقة','Water & Energy Sukuk', 50000, 8000, 3100, 4.5, 'open','مخصص لعوائد مشاريع المياه والطاقة النظيفة');

insert into public.social_funds (id, kind, name, balance) values
  ('f2000000-0000-4000-8000-000000000001','zakat','صندوق الزكاة', 186000),
  ('f2000000-0000-4000-8000-000000000002','donation','صندوق التبرعات النثرية', 94000),
  ('f2000000-0000-4000-8000-000000000003','qard_pool','تجمع القروض الحسنة', 210000);

insert into public.impact_metrics (project_id, name, value, unit) values
  ('b0000000-0000-4000-8000-000000000001','طن محاصيل منتجة سنوياً', 1450, 'طن'),
  ('b0000000-0000-4000-8000-000000000002','آبار ري شغالة', 45, 'بئر'),
  ('b0000000-0000-4000-8000-000000000004','زيارات طبية شهرياً', 3200, 'زيارة'),
  ('b0000000-0000-4000-8000-000000000006','منح ممنوحة', 3100, 'منحة'),
  ('b0000000-0000-4000-8000-000000000008','نقطة مياه تعمل', 62, 'نقطة'),
  ('b0000000-0000-4000-8000-000000000010','ميغاواط ساعة سنوياً', 1850, 'م.و.س'),
  ('b0000000-0000-4000-8000-000000000011','مشروع متناهٍ صغر ممول', 870, 'مشروع'),
  ('b0000000-0000-4000-8000-000000000012','أعمال نسائية ممولة', 240, 'مشروع');

insert into public.asset_leases (endowment_id, tenant, annual_rent, start_date, end_date, status) values
  ('c0000000-0000-4000-8000-000000000005','شركة النور للتسويق العقاري', 375000, current_date - 200, current_date + 1075, 'active'),
  ('c0000000-0000-4000-8000-000000000006','تعاونية سناء الزراعية', 91500, current_date - 100, current_date + 255, 'active');

insert into public.shariah_minutes (session_date, attendees, summary) values
  (current_date - 35, 'رئيس الهيئة الشرعية وعضوان', 'النظر في طلبات التمويل المعلقة، والموافقة على صيغة المضاربة لشركة طاقة الجنوب بعد استيفاء الشروط');

insert into public.distributions (endowment_id, total_return, dev_amount, projects_amount, waqif_amount, entry_date)
select id, round(value * 0.05), round(value * 0.05 * dev_pct / 100),
       round(value * 0.05 * projects_pct / 100), round(value * 0.05 * waqif_pct / 100), current_date
from public.endowments where id = 'c0000000-0000-4000-8000-000000000005';

update public.endowments set end_date = current_date + interval '8 years' where status = 'temporary' and end_date is null;
