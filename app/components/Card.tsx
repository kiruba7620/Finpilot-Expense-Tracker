type CardProps = {title: string; description: string;location:string; income: number};

export default function Card({ title, description,location,income }: CardProps) {
  return (
    <div className="p-4 border rounded-lg shadow-sm">
      <h2 className="text-lg font-semibold mb-2">{title}</h2>
      <p className="text-gray-600">{description}</p>
      <p className="text-gray-600"> {location}</p>
      <p className="text-gray-600">{income}</p>
    </div>
  );
}