import { useState, useMemo } from "react";
import { 
  useGetProducts, 
  useGetPrices, 
  useGetPlatforms,
  useGetPricingInsights,
  getExportPricesCsvUrl 
} from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { 
  Search, Filter, ArrowDownToLine, TrendingDown, 
  TrendingUp, Activity, IndianRupee, AlertCircle 
} from "lucide-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ResponsiveContainer, Cell
} from "recharts";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [selectedPlatformId, setSelectedPlatformId] = useState<number | null>(null);

  // Queries
  const { data: products = [], isLoading: isLoadingProducts } = useGetProducts();
  const { data: platforms = [] } = useGetPlatforms();
  
  const { data: prices = [], isLoading: isLoadingPrices } = useGetPrices({
    productId: selectedProductId || undefined,
    platformId: selectedPlatformId || undefined,
  }, {
    query: {
      enabled: selectedProductId !== null,
    }
  });

  const { data: insights } = useGetPricingInsights(
    { productId: selectedProductId! },
    { query: { enabled: selectedProductId !== null } }
  );

  // Filtering products locally for immediate search feel
  const filteredProducts = useMemo(() => {
    if (!searchQuery) return products;
    return products.filter(p => 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [products, searchQuery]);

  // Find lowest price to highlight
  const lowestPrice = useMemo(() => {
    if (!prices.length) return null;
    return Math.min(...prices.map(p => p.price));
  }, [prices]);

  const handleExport = () => {
    if (!selectedProductId) return;
    const url = getExportPricesCsvUrl({ productId: selectedProductId, platformId: selectedPlatformId || undefined });
    window.open(url, "_blank");
  };

  return (
    <Layout>
      <div className="space-y-8">
        
        {/* Header & Search Section */}
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between bg-card p-6 md:p-8 rounded-3xl border border-border shadow-sm">
          <div className="space-y-2 flex-1">
            <h1 className="text-3xl font-display font-bold text-foreground">Market Intelligence</h1>
            <p className="text-muted-foreground">Compare competitor pricing and discover market opportunities.</p>
            
            <div className="relative mt-4 max-w-xl">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-muted-foreground" />
              </div>
              <input
                type="text"
                placeholder="Search products (e.g., Milk, Rice, Bread)..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedProductId(null); // Reset selection on new search
                }}
                className="w-full pl-11 pr-4 py-4 rounded-2xl bg-background border-2 border-muted focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all text-lg placeholder:text-muted-foreground/60"
              />
              
              {/* Autocomplete Dropdown */}
              {searchQuery && selectedProductId === null && (
                <div className="absolute top-full mt-2 left-0 right-0 bg-card border border-border rounded-2xl shadow-xl overflow-hidden z-20 max-h-64 overflow-y-auto">
                  {isLoadingProducts ? (
                    <div className="p-4 text-center text-muted-foreground">Loading...</div>
                  ) : filteredProducts.length > 0 ? (
                    filteredProducts.map(product => (
                      <button
                        key={product.id}
                        onClick={() => {
                          setSelectedProductId(product.id);
                          setSearchQuery(product.name);
                        }}
                        className="w-full text-left px-6 py-4 hover:bg-muted/50 border-b last:border-b-0 border-border/50 flex justify-between items-center transition-colors"
                      >
                        <span className="font-semibold">{product.name}</span>
                        {product.category && (
                          <span className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-full">
                            {product.category}
                          </span>
                        )}
                      </button>
                    ))
                  ) : (
                    <div className="p-6 text-center text-muted-foreground flex flex-col items-center gap-2">
                      <AlertCircle className="h-6 w-6" />
                      <span>No products found matching "{searchQuery}"</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Empty State */}
        {!selectedProductId && (
          <div className="flex flex-col items-center justify-center py-24 px-4 border-2 border-dashed border-border/60 rounded-3xl bg-card/50">
            <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-6">
              <Search className="h-10 w-10 text-muted-foreground/50" />
            </div>
            <h3 className="text-2xl font-bold font-display text-foreground mb-2">Select a Product</h3>
            <p className="text-muted-foreground max-w-md text-center">
              Search and select a product above to view comparative pricing intelligence, historical data, and market positioning.
            </p>
          </div>
        )}

        {/* Data Dashboard (visible when product selected) */}
        {selectedProductId && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-both">
            
            {/* Action Bar */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Filter className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <select
                    value={selectedPlatformId || ""}
                    onChange={(e) => setSelectedPlatformId(e.target.value ? Number(e.target.value) : null)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-card focus:border-primary focus:ring-2 focus:ring-primary/20 appearance-none font-medium text-sm"
                  >
                    <option value="">All Platforms</option>
                    {platforms.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              
              <button
                onClick={handleExport}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 bg-card hover:bg-muted border border-border rounded-xl font-semibold text-foreground shadow-sm transition-all hover:shadow hover:-translate-y-0.5 active:translate-y-0"
              >
                <ArrowDownToLine className="w-4 h-4" />
                Export CSV Report
              </button>
            </div>

            {/* Insights Row */}
            {insights && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                <div className="bg-gradient-to-br from-[hsl(var(--success))] to-[hsl(160,84%,25%)] p-6 rounded-3xl text-white shadow-lg shadow-[hsl(var(--success))]/20">
                  <div className="flex items-center gap-2 mb-4 opacity-90">
                    <TrendingDown className="w-5 h-5" />
                    <span className="font-semibold text-sm">Cheapest Option</span>
                  </div>
                  <div className="text-3xl font-display font-bold">₹{insights.cheapestPrice.toFixed(2)}</div>
                  <div className="mt-1 text-sm font-medium opacity-90">at {insights.cheapestPlatform}</div>
                </div>

                <div className="bg-gradient-to-br from-[hsl(var(--destructive))] to-[hsl(348,83%,30%)] p-6 rounded-3xl text-white shadow-lg shadow-[hsl(var(--destructive))]/20">
                  <div className="flex items-center gap-2 mb-4 opacity-90">
                    <TrendingUp className="w-5 h-5" />
                    <span className="font-semibold text-sm">Most Expensive</span>
                  </div>
                  <div className="text-3xl font-display font-bold">₹{insights.mostExpensivePrice.toFixed(2)}</div>
                  <div className="mt-1 text-sm font-medium opacity-90">at {insights.mostExpensivePlatform}</div>
                </div>

                <div className="bg-card p-6 rounded-3xl border border-border shadow-sm flex flex-col justify-between">
                  <div className="flex items-center gap-2 mb-4 text-muted-foreground">
                    <Activity className="w-5 h-5" />
                    <span className="font-semibold text-sm">Market Average</span>
                  </div>
                  <div>
                    <div className="text-3xl font-display font-bold text-foreground">₹{insights.averagePrice.toFixed(2)}</div>
                    <div className="mt-1 text-sm text-muted-foreground font-medium">across all platforms</div>
                  </div>
                </div>

                <div className="bg-card p-6 rounded-3xl border border-border shadow-sm flex flex-col justify-between">
                  <div className="flex items-center gap-2 mb-4 text-muted-foreground">
                    <IndianRupee className="w-5 h-5" />
                    <span className="font-semibold text-sm">Price Variance</span>
                  </div>
                  <div>
                    <div className="text-3xl font-display font-bold text-foreground">₹{insights.priceDifference.toFixed(2)}</div>
                    <div className="mt-1 text-sm text-muted-foreground font-medium">max spread</div>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Chart Section */}
              <div className="lg:col-span-2 bg-card p-6 md:p-8 rounded-3xl border border-border shadow-sm">
                <h3 className="text-xl font-display font-bold mb-6">Platform Comparison</h3>
                <div className="h-[350px] w-full">
                  {isLoadingPrices ? (
                    <div className="w-full h-full flex items-center justify-center">Loading chart...</div>
                  ) : prices.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={prices} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                        <XAxis 
                          dataKey="platformName" 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12, fontWeight: 500 }}
                          dy={10}
                        />
                        <YAxis 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                          tickFormatter={(value) => `₹${value}`}
                        />
                        <RechartsTooltip 
                          cursor={{ fill: 'hsl(var(--muted)/0.4)' }}
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const data = payload[0].payload;
                              const isCheapest = data.price === lowestPrice;
                              return (
                                <div className="bg-popover border border-border shadow-xl p-4 rounded-xl">
                                  <p className="font-bold mb-1">{data.platformName}</p>
                                  <p className={cn(
                                    "text-2xl font-display font-bold",
                                    isCheapest ? "text-[hsl(var(--success))]" : "text-primary"
                                  )}>
                                    ₹{data.price.toFixed(2)}
                                  </p>
                                  {isCheapest && <span className="text-xs bg-[hsl(var(--success))]/10 text-[hsl(var(--success))] px-2 py-1 rounded-md mt-2 inline-block font-semibold">Best Price</span>}
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Bar 
                          dataKey="price" 
                          radius={[6, 6, 0, 0]}
                          animationDuration={1500}
                        >
                          {prices.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={entry.price === lowestPrice ? 'hsl(var(--success))' : `hsl(var(--chart-${(index % 5) + 1}))`} 
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">No data available for this selection.</div>
                  )}
                </div>
              </div>

              {/* Data Table Section */}
              <div className="bg-card p-6 md:p-8 rounded-3xl border border-border shadow-sm flex flex-col h-full">
                <h3 className="text-xl font-display font-bold mb-6">Detailed Pricing</h3>
                <div className="flex-1 overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-muted-foreground uppercase bg-muted/50">
                      <tr>
                        <th className="px-4 py-4 rounded-tl-xl rounded-bl-xl font-semibold">Platform</th>
                        <th className="px-4 py-4 font-semibold text-right">Price</th>
                        <th className="px-4 py-4 rounded-tr-xl rounded-br-xl font-semibold">Recorded</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {isLoadingPrices ? (
                        <tr><td colSpan={3} className="px-4 py-8 text-center text-muted-foreground">Loading prices...</td></tr>
                      ) : prices.length > 0 ? (
                        prices.map((price) => {
                          const isLowest = price.price === lowestPrice;
                          return (
                            <tr 
                              key={price.id} 
                              className={cn(
                                "group transition-colors",
                                isLowest ? "bg-[hsl(var(--success))]/5" : "hover:bg-muted/30"
                              )}
                            >
                              <td className="px-4 py-4 font-medium flex items-center gap-2">
                                {price.platformName}
                                {isLowest && <span className="w-2 h-2 rounded-full bg-[hsl(var(--success))] block" title="Lowest Price"></span>}
                              </td>
                              <td className={cn(
                                "px-4 py-4 font-display font-bold text-right",
                                isLowest ? "text-[hsl(var(--success))]" : "text-foreground"
                              )}>
                                ₹{price.price.toFixed(2)}
                              </td>
                              <td className="px-4 py-4 text-muted-foreground text-xs whitespace-nowrap">
                                {format(new Date(price.date), "MMM d, yyyy")}
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr><td colSpan={3} className="px-4 py-8 text-center text-muted-foreground">No records found.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>
    </Layout>
  );
}
