import { Button } from '../components/Button'
import { PageHero } from '../components/PageHero'

export function NotFound() {
  return (
    <PageHero
      eyebrow="404"
      title="This page has moved on."
      description="The page you're looking for isn't here, but the rest of Heritage Capital is ready when you are."
      crumb="Page not found"
    >
      <Button to="/" showArrow>
        Back to home
      </Button>
      <Button to="/contact" variant="secondary">
        Contact support
      </Button>
    </PageHero>
  )
}
