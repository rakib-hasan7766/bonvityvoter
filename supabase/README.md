# Supabase Migrations & Schema

এই ফোল্ডারে ডাটাবেস স্কিমা ও মাইগ্রেশন ফাইলগুলো থাকবে।

## কাজ শুরু করার নিয়ম
1. Supabase Dashboard → **SQL Editor**-এ গিয়ে [`inspect_schema.sql`](./inspect_schema.sql) রান করে বর্তমান টেবিল, কলাম ও RLS পলিসিগুলো দেখে `supabase/schema_baseline.sql` ফাইলে সংরক্ষণ করুন।
2. ধাপ ১ থেকে প্রতিটি ডাটাবেস পরিবর্তন `supabase/migrations/NNN_<name>.sql` ফাইলে যাবে, এবং প্রতিটি মাইগ্রেশনের সাথে একটি rollback SQL (`NNN_<name>.rollback.sql`) থাকবে।
3. কোনো PR merge করার আগে সংশ্লিষ্ট migration Supabase-এ রান করে নিতে হবে।
