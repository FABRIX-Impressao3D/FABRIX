import { LockKeyhole } from 'lucide-react'
import Container from '../ui/Container'
import Logo from '../ui/Logo'

const CheckoutHeader = () => {
  return (
    <header className="bg-card">
      <Container className="flex h-20 items-center gap-4 lg:gap-9">
        <Logo />
        <div className="flex flex-1 items-center justify-end text-[13px] text-ink-muted sm:justify-between">
          <span className="hidden sm:inline">Finalização de compra</span>
          <span className="flex items-center gap-2">
            <LockKeyhole size={16} className="text-action" aria-hidden />
            Ambiente de compra seguro
          </span>
        </div>
      </Container>
    </header>
  )
}

export default CheckoutHeader