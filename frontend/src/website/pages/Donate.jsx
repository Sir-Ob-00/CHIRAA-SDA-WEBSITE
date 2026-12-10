import { useWebsiteContent } from '../../content/useWebsiteContent';
import GivingInformation from './Donate/GivingInformation';
const Donate = () => {
  const content = useWebsiteContent().donate;
  return (
    <div className="min-h-screen bg-church-beige-light py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold text-church-text-dark text-center mb-8">{content.title}</h1>
        <GivingInformation content={content} />
      </div>
    </div>
  );
};

export default Donate;