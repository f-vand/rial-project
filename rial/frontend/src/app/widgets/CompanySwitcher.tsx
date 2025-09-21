import { useEffect, useState } from "react";
import { setCompanyId, getCompanyId } from "@/api/client";

export default function CompanySwitcher() {
    const [value, setValue] = useState<string>(getCompanyId() || "");

    useEffect(() => setCompanyId(value || null), [value]);

    return (
        <div className="flex items-center gap-2">
            <label className="text-sm text-slate-600">Company ID</label>
            <input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="e.g., 1"
                className="w-28 rounded-md border px-2 py-1.5 text-sm"
            />
        </div>
    );
}
