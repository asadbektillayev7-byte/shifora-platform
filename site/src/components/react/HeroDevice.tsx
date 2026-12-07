import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'

type Props = {
  desk: string
  phone: string
  deskAlt: string
  phoneAlt: string
  float: { label: string; name: string; value: string; status: string; time: string }
}

/** Hero picture: the nurse dashboard in a browser window, tilted back, that settles flat as the page scrolls. */
export default function HeroDevice({ desk, phone, deskAlt, phoneAlt, float }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.25'] })
  const rotate = useTransform(scrollYProgress, [0, 1], [24, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [0.92, 1])
  const lift = useTransform(scrollYProgress, [0, 1], [40, 0])
  const phoneY = useTransform(scrollYProgress, [0, 1], [90, 0])

  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[1120px] pb-10 [perspective:1600px]">
      <motion.div
        style={reduce ? undefined : { rotateX: rotate, scale, y: lift, transformOrigin: 'center bottom' }}
        className="relative z-[1]"
      >
        <div className="browser">
        <div className="browser__bar" aria-hidden="true">
          <span className="browser__dots"><i /><i /><i /></span>
          <span className="browser__url">shifora-platform.vercel.app/shifoxona</span>
        </div>
        <img src={desk} alt={deskAlt} width={1440} height={900} fetchPriority="high" />
        </div>
      </motion.div>

      <motion.div
        style={reduce ? undefined : { y: phoneY }}
        className="absolute bottom-0 left-[-1%] z-[2] w-[clamp(110px,19%,210px)]"
      >
        <figure className="android">
          <img src={phone} alt={phoneAlt} width={390} height={844} loading="eager" />
        </figure>
      </motion.div>

      <div className="absolute right-[-1%] top-[6%] z-[3]" aria-hidden="true">
        <div className="hero-alert beam">
          <span className="hero-alert__label">{float.label}</span>
          <span className="hero-alert__row"><strong>{float.name}</strong><span className="num hero-alert__value">{float.value}</span></span>
          <span className="hero-alert__status">{float.status}</span>
          <span className="hero-alert__time">{float.time}</span>
        </div>
      </div>
    </div>
  )
}
