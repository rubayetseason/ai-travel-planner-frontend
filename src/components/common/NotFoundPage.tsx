import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="text-slate-800 bg-[#f6f4ef] flex flex-col justify-center items-center gap-5 h-screen">
      <h2 className="text-3xl font-comforter">Not Found</h2>
      <p className="text-lg font-raleway">Could not find requested resource</p>
      <Link to="/">
        <Button variant="outline">
          Return Home
        </Button>
      </Link>
    </div>
  );
}
