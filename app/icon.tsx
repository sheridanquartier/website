import { ImageResponse } from 'next/og'

const ICON_SIZES = [
  { id: '192', size: 192 },
  { id: '512', size: 512 },
] as const

export const contentType = 'image/png'

export function generateImageMetadata() {
  return ICON_SIZES.map(({ id, size }) => ({
    id,
    size: { width: size, height: size },
    contentType,
  }))
}

/**
 * Generic Sheridan Quartier community mark: a terracotta sun above three
 * abstract house/arch forms on the forest-green brand surface. The mark stays
 * inside the maskable safe zone and intentionally imitates no project logo.
 */
function CommunityMark({ size }: { size: number }) {
  const unit = size / 512
  const px = (value: number) => Math.round(value * unit)
  const houseHeights = [128, 176, 146]
  const houseOpacity = [0.86, 1, 0.92]

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(145deg, #3f5d4f 0%, #344d41 55%, #23352c 100%)',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: px(140),
          left: px(140),
          display: 'flex',
          width: px(232),
          height: px(232),
          borderRadius: '50%',
          background: 'rgba(197, 141, 112, 0.24)',
        }}
      />
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: px(18),
        }}
      >
        <div
          style={{
            display: 'flex',
            width: px(86),
            height: px(86),
            borderRadius: '50%',
            background: '#c58d70',
          }}
        />
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: px(14),
            height: px(176),
          }}
        >
          {houseHeights.map((height, index) => (
            <div
              key={height}
              style={{
                display: 'flex',
                width: px(76),
                height: px(height),
                borderTopLeftRadius: `${px(38)}px`,
                borderTopRightRadius: `${px(38)}px`,
                borderBottomLeftRadius: `${px(12)}px`,
                borderBottomRightRadius: `${px(12)}px`,
                background: '#f5f2eb',
                opacity: houseOpacity[index],
              }}
            />
          ))}
        </div>
        <div
          style={{
            display: 'flex',
            width: px(252),
            height: px(16),
            borderRadius: `${px(8)}px`,
            background: '#c58d70',
          }}
        />
      </div>
    </div>
  )
}

export default async function Icon({ id }: { id: Promise<string> }) {
  const resolvedId = await id
  const icon = ICON_SIZES.find((entry) => entry.id === resolvedId) ?? ICON_SIZES[1]

  return new ImageResponse(<CommunityMark size={icon.size} />, {
    width: icon.size,
    height: icon.size,
  })
}
