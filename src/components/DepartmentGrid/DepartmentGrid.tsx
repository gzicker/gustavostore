import { Section } from '@faststore/core'
import {
  Image_unstable as Image,
  Link_unstable as Link,
} from '@faststore/core/experimental'

import styles from './department-grid.module.scss'

export interface DepartmentGridProps {
  title: string
  departments: Array<{
    name: string
    url: string
    tone: 'fashion' | 'home' | 'grocery' | 'business'
    image: { src: string; alt: string }
    links?: Array<{ text: string; url: string }>
  }>
}

function DepartmentGrid({ title, departments = [] }: DepartmentGridProps) {
  return (
    <Section className={`${styles.grid} section-departments layout__section`}>
      <div className="layout__content">
        <h2 className="text__title-section">{title}</h2>
        <ul data-departments>
          {departments.map(({ name, url, tone, image, links = [] }) => (
            <li key={url} data-tone={tone}>
              <Link href={url} data-department>
                <span data-department-image>
                  <Image
                    src={image.src}
                    alt=""
                    width={320}
                    height={320}
                    sizes="(max-width: 768px) 45vw, 20vw"
                  />
                </span>
                <span data-department-name>{name}</span>
              </Link>
              <ul data-department-links>
                {links.map((link) => (
                  <li key={link.url}>
                    <Link href={link.url}>{link.text}</Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  )
}

DepartmentGrid.$componentKey = 'DepartmentGrid'

export default DepartmentGrid
