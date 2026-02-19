import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F5F5F7]">
      <div className="max-w-4xl w-full px-4 text-center">
        <h1 className="text-6xl font-bold text-[#1D1D1F] mb-4">
          欣荣 - 租车企业智能安全运营系统
        </h1>
        <p className="text-xl text-[#86868B] mb-8">车队管理平台 v1.0</p>
        <Link
          href="/login"
          className="bg-gradient-to-r from-[#007AFF] to-[#0051D5] hover:from-[#0051D5] hover:to-[#003FA0] text-white font-semibold py-3 px-8 rounded-xl text-lg transition-all shadow-lg hover:shadow-xl inline-block"
        >
          进入系统
        </Link>
      </div>
    </main>
  );
}
