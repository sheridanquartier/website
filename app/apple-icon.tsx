import { ImageResponse } from 'next/og'

export const size = {
  width: 180,
  height: 180,
}

export const contentType = 'image/png'

/**
 * Apple touch icon variant of the generic Sheridan Quartier community mark.
 * iOS applies its own rounded mask, so the forest background stays full-bleed.
 */
export default function AppleIcon() {
  const unit = size.width / 512
  const px = (value: number) => Math.round(value * unit)
  const houseHeights = [128, 176, 146]
  const houseOpacity = [0.86, 1, 0.92]

  return new ImageResponse(
    (
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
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
    ),
    size
  )
}
