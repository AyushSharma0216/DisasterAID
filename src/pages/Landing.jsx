import Nav from '../components/common/Nav.jsx'
import Footer from '../components/common/Footer.jsx'
import HorizonRule from '../components/common/HorizonRule.jsx'
import HeroAct from '../components/landing/HeroAct.jsx'
import ChaosAct from '../components/landing/ChaosAct.jsx'
import TransformationAct from '../components/landing/TransformationAct.jsx'
import IntelligenceAct from '../components/landing/IntelligenceAct.jsx'
import CommandAct from '../components/landing/CommandAct.jsx'
import RescueAct from '../components/landing/RescueAct.jsx'
import FinalCTA from '../components/landing/FinalCTA.jsx'

export default function Landing() {
  return (
    <div className="min-h-screen bg-base text-ink">
      <Nav overlay />
      <main>
        <HeroAct />
        <HorizonRule label="FILE 02 · SIGNAL INTAKE" />
        <ChaosAct />
        <HorizonRule label="FILE 03 · PIPELINE" />
        <TransformationAct />
        <HorizonRule label="FILE 04 · AI VERDICT" />
        <IntelligenceAct />
        <HorizonRule label="FILE 05 · COMMAND" />
        <CommandAct />
        <HorizonRule label="FILE 06 · DISPATCH" />
        <RescueAct />
        <HorizonRule label="FILE 07 · READY" />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  )
}
