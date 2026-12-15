const fireflies = Array.from({ length: 20 }, (_, index) => ({
  left: `${(index * 47 + 13) % 97}%`,
  top: `${(index * 31 + 9) % 88}%`,
  duration: `${9 + (index % 7) * 1.7}s`,
  delay: `${-((index * 1.9) % 13)}s`,
  drift: `${((index % 5) - 2) * 22}px`,
}))

function FocusFireflies() {
  return (
    <div className="focus-fireflies" aria-hidden="true">
      {fireflies.map((firefly, index) => (
        <span
          key={index}
          className="focus-firefly"
          style={{
            left: firefly.left,
            top: firefly.top,
            '--firefly-duration': firefly.duration,
            '--firefly-delay': firefly.delay,
            '--firefly-drift': firefly.drift,
          }}
        />
      ))}
    </div>
  )
}

export default FocusFireflies
