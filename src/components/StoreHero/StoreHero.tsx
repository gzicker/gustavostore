import { Section } from '@faststore/core'
import {
  Image_unstable as Image,
  Link_unstable as Link,
} from '@faststore/core/experimental'

import styles from './store-hero.module.scss'

export interface StoreHeroProps {
  title: string
  subtitle?: string
  link?: { text: string; url: string }
  secondaryLink?: { text?: string; url?: string }
  tone?: 'fashion' | 'home' | 'grocery' | 'business'
  size?: 'large' | 'compact'
  imageSide?: 'left' | 'right'
  images?: Array<{ src: string; alt: string }>
}

function StoreHero({
  title,
  subtitle,
  link,
  secondaryLink,
  tone = 'home',
  size = 'large',
  imageSide = 'right',
  images = [],
}: StoreHeroProps) {
  const large = size === 'large'
  const Title = large ? 'h1' : 'h2'

  return (
    <Section className={`${styles.hero} section-store-hero`}>
      <div
        className="layout__content"
        data-hero
        data-tone={tone}
        data-size={size}
        data-side={imageSide}
      >
        <div data-hero-copy>
          <Title>{title}</Title>
          {subtitle && <p>{subtitle}</p>}
          <div data-hero-actions>
            {link?.url && (
              <Link href={link.url} data-hero-cta>
                {link.text}
              </Link>
            )}
            {secondaryLink?.url && secondaryLink.text && (
              <Link href={secondaryLink.url} data-hero-more>
                {secondaryLink.text}
              </Link>
            )}
          </div>
        </div>
        <div data-hero-images data-count={Math.min(images.length, 3)}>
          {images.slice(0, 3).map(({ src, alt }) => (
            <Image
              key={src}
              src={src}
              alt={alt}
              width={560}
              height={560}
              sizes="(max-width: 768px) 60vw, 35vw"
              loading={large ? 'eager' : 'lazy'}
            />
          ))}
        </div>
      </div>
    </Section>
  )
}

StoreHero.$componentKey = 'StoreHero'

export default StoreHero
