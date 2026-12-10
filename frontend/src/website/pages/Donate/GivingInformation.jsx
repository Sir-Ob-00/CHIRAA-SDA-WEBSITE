export default function GivingInformation({ content }) {
  return (
    <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <p className="text-lg text-church-text-dark opacity-80 mb-6">
            {content.description}
          </p>
          <p className="text-church-text-dark opacity-80">
            {content.notice}
          </p>
        </div>
  );
}
