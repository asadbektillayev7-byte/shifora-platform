import BeadCapsule from './BeadCapsule'

/** The capsule as it appears on the website: Shifora colours, fixed at the research figure. */
export default function CapsuleScene({ label, keyboardHint, mix = 55 }: { label: string; keyboardHint?: string; mix?: number }) {
  return (
    <BeadCapsule
      label={label}
      keyboardHint={keyboardHint}
      backgroundColor="transparent"
      fastColor="#34b08f"
      pearlColor="#f6f4ee"
      reflectionColor="#2d4b44"
      floorColor="#f6f4ee"
      floorOpacity={10}
      mix={mix}
      size={600}
      fill={58}
      beadSize={8.5}
      thickness={0.95}
      tilt={-50}
      lean={16}
      rock={10}
      hover={7}
    />
  )
}
