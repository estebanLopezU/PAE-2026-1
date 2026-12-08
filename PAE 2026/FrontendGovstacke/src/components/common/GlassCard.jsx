export default function GlassCard({ children, className = '', style, ...resto }) {
  return (
    <div className={`glass-card rounded-2xl ${className}`} style={style} {...resto}>
      {children}
    </div>
  )
}
