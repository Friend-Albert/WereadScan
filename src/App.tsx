import { HomepageTopSection } from './components/homepage/HomepageTopSection'

function App() {
  return (
    <main className="min-h-screen px-5 py-8 text-stone-900 sm:px-8 lg:px-12 lg:py-10">
      <div className="mx-auto max-w-7xl">
        <section className="mb-8 max-w-4xl">
          <span className="inline-flex rounded-full border border-stone-300/80 bg-white/70 px-3 py-1 text-[11px] tracking-[0.28em] text-stone-500 uppercase backdrop-blur">
            WeRead Reading Surface
          </span>
          <h1 className="mt-5 text-5xl leading-[0.94] tracking-[-0.045em] text-stone-950 sm:text-6xl lg:text-7xl">
            先把你的阅读轨迹摊开来看。
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-stone-600 sm:text-lg">
            这一版首页先聚焦年度阅读时间线：按年份回看、按周展开，再用月份层把整年的阅读节奏摊开。目标不是做数据大盘，而是让阅读节奏和长期积累变得一眼可见。
          </p>
        </section>

        <HomepageTopSection />
      </div>
    </main>
  )
}

export default App
