import { Layout } from "@/components/layout";
import { useGetDashboardStats } from "@workspace/api-client-react";
import { Package, Tag, TrendingDown, Clock } from "lucide-react";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: stats, isLoading } = useGetDashboardStats();

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Platform Overview</h1>
          <p className="text-muted-foreground mt-1">High-level metrics across all tracked products and platforms.</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-card p-6 rounded-3xl border border-border h-32 animate-pulse flex flex-col justify-between">
                <div className="h-4 bg-muted rounded w-1/3"></div>
                <div className="h-8 bg-muted rounded w-1/2 mt-4"></div>
              </div>
            ))}
          </div>
        ) : stats ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-card p-6 rounded-3xl border border-border shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform duration-500">
                  <Package className="w-24 h-24" />
                </div>
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2.5 bg-primary/10 rounded-xl text-primary">
                      <Package className="w-5 h-5" />
                    </div>
                    <span className="font-semibold text-muted-foreground text-sm uppercase tracking-wider">Total Products</span>
                  </div>
                  <div className="text-4xl font-display font-bold">{stats.totalProducts}</div>
                </div>
              </div>

              <div className="bg-card p-6 rounded-3xl border border-border shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform duration-500">
                  <Tag className="w-24 h-24" />
                </div>
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2.5 bg-[hsl(var(--success))]/10 rounded-xl text-[hsl(var(--success))]">
                      <TrendingDown className="w-5 h-5" />
                    </div>
                    <span className="font-semibold text-muted-foreground text-sm uppercase tracking-wider">Cheapest Platform</span>
                  </div>
                  <div className="text-3xl font-display font-bold leading-tight">{stats.cheapestPlatform}</div>
                  <p className="text-xs text-muted-foreground mt-2">Offers the lowest prices most frequently</p>
                </div>
              </div>

              <div className="bg-card p-6 rounded-3xl border border-border shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform duration-500">
                  <TrendingDown className="w-24 h-24" />
                </div>
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2.5 bg-accent rounded-xl text-primary">
                      <TrendingDown className="w-5 h-5" />
                    </div>
                    <span className="font-semibold text-muted-foreground text-sm uppercase tracking-wider">Average Price</span>
                  </div>
                  <div className="text-4xl font-display font-bold text-primary">₹{stats.averagePrice.toFixed(2)}</div>
                  <p className="text-xs text-muted-foreground mt-2">Across entire database</p>
                </div>
              </div>
            </div>

            <div className="bg-card rounded-3xl border border-border shadow-sm overflow-hidden mt-8">
              <div className="p-6 border-b border-border/50 flex items-center justify-between">
                <h3 className="text-xl font-display font-bold flex items-center gap-2">
                  <Clock className="w-5 h-5 text-primary" /> 
                  Recently Updated Prices
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted-foreground uppercase bg-muted/30">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Product</th>
                      <th className="px-6 py-4 font-semibold">Platform</th>
                      <th className="px-6 py-4 font-semibold text-right">Price</th>
                      <th className="px-6 py-4 font-semibold text-right">Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {stats.recentPrices.length > 0 ? (
                      stats.recentPrices.map((price) => (
                        <tr key={price.id} className="hover:bg-muted/20 transition-colors">
                          <td className="px-6 py-4 font-medium text-foreground">{price.productName}</td>
                          <td className="px-6 py-4">
                            <span className="px-2.5 py-1 rounded-lg bg-accent text-primary text-xs font-semibold">
                              {price.platformName}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-display font-bold text-right">₹{price.price.toFixed(2)}</td>
                          <td className="px-6 py-4 text-muted-foreground text-right">
                            {format(new Date(price.date), "MMM d, HH:mm")}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">No recent updates.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </Layout>
  );
}
