declare module 'dagre' {
  export namespace graphlib {
    export class Graph {
      constructor(opt?: Record<string, unknown>);
      setGraph(opt: Record<string, unknown>): this;
      graph(): Record<string, unknown>;
      setDefaultEdgeLabel(callback: () => Record<string, unknown>): this;
      setNode(name: string, opt: Record<string, unknown>): this;
      node(name: string): { x: number; y: number; width: number; height: number; [key: string]: unknown };
      setEdge(source: string, target: string, opt?: Record<string, unknown>): this;
      edge(source: string, target: string): Record<string, unknown>;
      nodes(): string[];
      edges(): Array<{ v: string; w: string; name?: string }>;
    }
  }

  export function layout(graph: graphlib.Graph): void;

  const dagre: {
    graphlib: typeof graphlib;
    layout: typeof layout;
  };

  export default dagre;
}
