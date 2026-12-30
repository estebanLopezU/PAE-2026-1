import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { Search, ZoomIn, ZoomOut, Maximize2, Zap, X, Network, ArrowUpRight, Share2, MapPin, Box, Play, Pause, Layers } from 'lucide-react';
import PanelControl from './red/PanelControl';
import { relationshipsApi, sectorsApi } from '../services/api';
import MapaConexiones from './red/MapaConexiones';
import { tr } from '../i18n/traductor'
import { anilloPara, conexionesDe, departamentosDe, posicionesEnMapa } from './red/geoRed';

// La vista 3D trae una libreria pesada: solo se descarga cuando se abre.
const Red3D = lazy(() => import('./red/Red3D'));

const HUB_RADIUS = 320;
const ENTITY_RADIUS = 150;
const ROOT_COLOR = '#FBBF24';

function hexWithAlpha(hex, alpha255) {
  const h = hex.replace('#', '');
  return `#${h}${Math.round(alpha255).toString(16).padStart(2, '0')}`;
}

function getConnectedEntities(node, graphData) {
  if (!node) return [];
  const connected = new Map(); // id -> { node, linkCount }
  graphData.links.forEach(link => {
    const sId = typeof link.source === 'object' ? link.source.id : link.source;
    const tId = typeof link.target === 'object' ? link.target.id : link.target;
    const otherId = sId === node.id ? tId : tId === node.id ? sId : null;
    if (!otherId) return;
    const otherNode = graphData.nodes.find(n => n.id === otherId);
    if (!otherNode || otherNode.level !== 'entity') return;
    if (connected.has(otherId)) {
      connected.get(otherId).linkCount += 1;
    } else {
      connected.set(otherId, { node: otherNode, linkCount: 1 });
    }
  });
  return Array.from(connected.values()).sort((a, b) => b.linkCount - a.linkCount);
}

export default function RelationshipGraph() {
  const [rawData, setRawData] = useState({ nodes: [], links: [] });
  const [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [hoverNode, setHoverNode] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [clickedNode, setClickedNode] = useState(null);
  const [highlightNodes, setHighlightNodes] = useState(new Set());
  const [highlightLinks, setHighlightLinks] = useState(new Set());
  const fgRef = useRef();
  const mapaRef = useRef(null);
  // Tamaño real del recuadro: sin esto la red se dibuja con el ancho de la ventana
  // y en celular queda cortada.
  const [tam, setTam] = useState({ w: 0, h: 0 });
  const observadorRef = useRef(null);
  const contRef = useCallback((el) => {
    observadorRef.current?.disconnect();
    if (!el) return;
    const medir = () => setTam(prev => {
      const w = Math.round(el.clientWidth);
      const h = Math.round(el.clientHeight);
      return prev.w === w && prev.h === h ? prev : { w, h };
    });
    medir();
    observadorRef.current = new ResizeObserver(medir);
    observadorRef.current.observe(el);
  }, []);
  const estrecho = tam.w > 0 && tam.w < 560;
  const limites = useMemo(() => anilloPara(estrecho).limites, [estrecho]);
  const [vista, setVista] = useState('red'); // 'red' (arbol) | 'mapa' | '3d'
  const [inclinado, setInclinado] = useState(false); // mapa en perspectiva
  const [recorrido, setRecorrido] = useState(false); // recorrido automatico por sectores
  const [redLista, setRedLista] = useState(false); // la animacion de entrada del arbol ya mostro los enlaces
  const inicioRedRef = useRef(0);
  const [enfoque, setEnfoque] = useState(null);

  useEffect(() => {
    Promise.all([
      relationshipsApi.getGraph(),
      sectorsApi.getAll(),
    ])
      .then(([relRes, secRes]) => {
        const data = relRes.data;
        const secData = secRes.data?.items || secRes.data || [];
        setRawData(data);
        setSectors(secData);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error loading graph:', err);
        setLoading(false);
      });
  }, []);

  const { graphData, entityNodes, hubCount } = useMemo(() => {
    if (!rawData.nodes.length) {
      return { graphData: { nodes: [], links: [] }, entityNodes: [], hubCount: 0 };
    }

    // Normalize all IDs to strings
    const rawNodes = rawData.nodes.map(n => ({ ...n, id: String(n.id) }));
    const nodesById = new Map(rawNodes.map(n => [n.id, n]));

    // Group entity IDs by sector
    const entitiesBySector = {};
    rawNodes.forEach(n => {
      const sec = n.sector || 'Otros';
      if (!entitiesBySector[sec]) entitiesBySector[sec] = [];
      entitiesBySector[sec].push(n.id);
    });

    const sortedSectors = Object.keys(entitiesBySector)
      .map(name => {
        const s = sectors.find(sec => sec.name === name);
        return { name, color: s?.color || '#94A3B8', count: entitiesBySector[name].length };
      })
      .sort((a, b) => b.count - a.count);

    const rootNode = {
      id: 'root',
      name: 'Estado Colombiano',
      val: 20,
      level: 'root',
      x: 0,
      y: 0,
    };

    const hubNodes = sortedSectors.map((s, i) => {
      const angle = (i / sortedSectors.length) * 2 * Math.PI - Math.PI / 2;
      return {
        id: `hub-${s.name}`,
        name: s.name,
        sector: s.name,
        color: s.color,
        val: 10 + s.count * 0.3,
        level: 'hub',
        x: Math.cos(angle) * HUB_RADIUS,
        y: Math.sin(angle) * HUB_RADIUS,
      };
    });

    const hubBySector = new Map(hubNodes.map(h => [h.sector, h]));

    const allNodes = [rootNode, ...hubNodes];
    const positionedEntityIds = new Set();

    sortedSectors.forEach((sec) => {
      const hub = hubBySector.get(sec.name);
      const ids = entitiesBySector[sec.name];
      const count = ids.length;
      const baseAngle = Math.atan2(hub.y, hub.x);
      const spread = Math.min(Math.PI / 1.3, Math.max(Math.PI / 6, count * 0.28));

      ids.forEach((eid, j) => {
        const entity = nodesById.get(eid);
        if (!entity) return;
        const offset = count === 1 ? 0 : (j - (count - 1) / 2) * (spread / (count - 1));
        const angle = baseAngle + offset;
        entity.x = hub.x + Math.cos(angle) * ENTITY_RADIUS;
        entity.y = hub.y + Math.sin(angle) * ENTITY_RADIUS;
        entity.color = sec.color;
        entity.level = 'entity';
        entity.hubId = hub.id;
        allNodes.push(entity);
        positionedEntityIds.add(eid);
      });
    });

    // Fallback for any orphan node
    rawNodes.forEach(n => {
      if (!positionedEntityIds.has(n.id)) {
        n.x = (Math.random() - 0.5) * 300;
        n.y = (Math.random() - 0.5) * 300;
        n.color = '#94A3B8';
        n.level = 'entity';
        allNodes.push(n);
      }
    });

    // Build links
    const structuralLinks = hubNodes.map(h => ({
      source: rootNode.id,
      target: h.id,
      type: 'structural',
      value: 3,
    }));

    allNodes.forEach(n => {
      if (n.level === 'entity' && n.hubId) {
        structuralLinks.push({
          source: n.hubId,
          target: n.id,
          type: 'structural',
          value: 1,
        });
      }
    });

    const validIds = new Set(allNodes.map(n => n.id));
    const dataLinks = (rawData.links || [])
      .map(link => ({
        ...link,
        source: String(link.source),
        target: String(link.target),
        type: 'data',
        value: 1,
      }))
      .filter(link => validIds.has(link.source) && validIds.has(link.target));

    return {
      graphData: { nodes: allNodes, links: [...structuralLinks, ...dataLinks] },
      entityNodes: rawNodes,
      hubCount: hubNodes.length,
    };
  }, [rawData, sectors]);

  const nodosEntidad = useMemo(() => graphData.nodes.filter(n => n.level === 'entity'), [graphData]);
  const departamentos = useMemo(() => departamentosDe(nodosEntidad), [nodosEntidad]);
  const posiciones = useMemo(() => posicionesEnMapa(graphData.nodes, estrecho), [graphData, estrecho]);

  const connectedEntities = useMemo(() => {
    if (!clickedNode) return [];
    if (clickedNode.level === 'entity') return conexionesDe([clickedNode.id], graphData.nodes, graphData.links);
    if (clickedNode.level === 'departamento') {
      const miembros = nodosEntidad.filter(n => n.department === clickedNode.name).map(n => n.id);
      return conexionesDe(miembros, graphData.nodes, graphData.links);
    }
    return getConnectedEntities(clickedNode, graphData);
  }, [clickedNode, graphData, nodosEntidad]);

  const applyHighlight = useCallback((node) => {
    const newHN = new Set();
    const newHL = new Set();
    if (node && node.level === 'departamento') {
      // Todas las entidades del departamento y sus conexiones hacia fuera y dentro.
      const miembros = new Set(graphData.nodes.filter(n => n.level === 'entity' && n.department === node.name).map(n => n.id));
      graphData.nodes.forEach(n => { if (miembros.has(n.id)) newHN.add(n); });
      graphData.links.forEach(link => {
        if (link.type !== 'data') return;
        const sId = typeof link.source === 'object' ? link.source.id : link.source;
        const tId = typeof link.target === 'object' ? link.target.id : link.target;
        if (miembros.has(sId) || miembros.has(tId)) {
          newHL.add(link);
          const sNode = graphData.nodes.find(n => n.id === sId);
          const tNode = graphData.nodes.find(n => n.id === tId);
          if (sNode) newHN.add(sNode);
          if (tNode) newHN.add(tNode);
        }
      });
    } else if (node) {
      newHN.add(node);
      graphData.links.forEach(link => {
        const sId = typeof link.source === 'object' ? link.source.id : link.source;
        const tId = typeof link.target === 'object' ? link.target.id : link.target;
        if (sId === node.id || tId === node.id) {
          newHL.add(link);
          const sNode = graphData.nodes.find(n => n.id === sId);
          const tNode = graphData.nodes.find(n => n.id === tId);
          if (sNode) newHN.add(sNode);
          if (tNode) newHN.add(tNode);
        }
      });
      if (node.level === 'hub') {
        const miembros = new Set();
        graphData.nodes.forEach(n => {
          if (n.hubId === node.id) { newHN.add(n); miembros.add(n.id); }
        });
        // Tambien las conexiones de datos de las entidades del sector.
        graphData.links.forEach(link => {
          if (link.type !== 'data') return;
          const sId = typeof link.source === 'object' ? link.source.id : link.source;
          const tId = typeof link.target === 'object' ? link.target.id : link.target;
          if (miembros.has(sId) || miembros.has(tId)) newHL.add(link);
        });
      }
      if (node.level === 'root') {
        graphData.nodes.forEach(n => newHN.add(n));
        graphData.links.forEach(l => newHL.add(l));
      }
    }
    setHighlightNodes(newHN);
    setHighlightLinks(newHL);
  }, [graphData]);

  const handleNodeHover = useCallback(node => {
    setHoverNode(node || null);
    if (!clickedNode) {
      applyHighlight(node);
    }
  }, [clickedNode, applyHighlight]);

  const handleLinkHover = useCallback(link => {
    const newHN = new Set();
    const newHL = new Set();
    if (link) {
      newHL.add(link);
      const sId = typeof link.source === 'object' ? link.source.id : link.source;
      const tId = typeof link.target === 'object' ? link.target.id : link.target;
      const sNode = graphData.nodes.find(n => n.id === sId);
      const tNode = graphData.nodes.find(n => n.id === tId);
      if (sNode) newHN.add(sNode);
      if (tNode) newHN.add(tNode);
    }
    setHoverNode(null);
    if (!clickedNode) {
      setHighlightNodes(newHN);
      setHighlightLinks(newHL);
    }
  }, [clickedNode, graphData]);

  const handleNodeClick = useCallback(node => {
    if (!node) return;
    setRecorrido(false); // un clic de la persona detiene el recorrido automatico
    if (clickedNode && clickedNode.id === node.id) {
      setClickedNode(null);
      setHighlightNodes(new Set());
      setHighlightLinks(new Set());
    } else {
      setClickedNode(node);
      applyHighlight(node);
    }
  }, [clickedNode, applyHighlight]);

  const clearSelection = () => {
    setClickedNode(null);
    setSelectedNode(null);
    setSearchTerm('');
    setHighlightNodes(new Set());
    setHighlightLinks(new Set());
    setHoverNode(null);
    setEnfoque(null);
    setRecorrido(false);
  };

  // Recorrido automatico: va resaltando el nucleo y cada sector, uno tras otro.
  const pasosRecorrido = useMemo(() => graphData.nodes.filter(n => n.level === 'root' || n.level === 'hub'), [graphData]);
  useEffect(() => {
    if (!recorrido || !pasosRecorrido.length) return undefined;
    let i = 0;
    const paso = () => {
      const nodo = pasosRecorrido[i % pasosRecorrido.length];
      setClickedNode(nodo);
      applyHighlight(nodo);
      i += 1;
    };
    paso();
    const t = setInterval(paso, 3200);
    return () => clearInterval(t);
  }, [recorrido, pasosRecorrido, applyHighlight]);

  // Animacion de entrada del arbol: primero el nucleo, luego sectores, entidades y enlaces.
  useEffect(() => {
    if (vista !== 'red') return undefined;
    inicioRedRef.current = performance.now();
    setRedLista(false);
    const t = setTimeout(() => setRedLista(true), 1500);
    return () => clearTimeout(t);
  }, [vista]);

  const idsResaltados = useMemo(() => new Set([...highlightNodes].map(n => n.id)), [highlightNodes]);

  // Cifras del panel de control para lo seleccionado.
  const resumen = useMemo(() => {
    if (!clickedNode) return null;
    const datos = [...highlightLinks].filter(l => l.type === 'data');
    const porProtocolo = new Map();
    datos.forEach(l => porProtocolo.set(l.protocol || 'Otro', (porProtocolo.get(l.protocol || 'Otro') || 0) + 1));
    const nivel = clickedNode.level;
    const lista = nivel === 'root' ? nodosEntidad : connectedEntities.map(c => c.node);
    return {
      nivel,
      nombre: clickedNode.name,
      detalle: nivel === 'entity' ? [clickedNode.sector, clickedNode.department].filter(Boolean).join(' · ') : null,
      conexiones: datos.length,
      entidades: lista.length,
      etiquetaEntidades: nivel === 'entity' || nivel === 'departamento' ? 'Conectadas' : 'Entidades',
      departamentos: new Set(lista.map(n => n.department).filter(Boolean)).size,
      protocolos: [...porProtocolo.entries()].map(([nombre, total]) => ({ nombre, total })).sort((a, b) => b.total - a.total),
    };
  }, [clickedNode, highlightLinks, connectedEntities, nodosEntidad]);

  // Lleva la vista activa hasta un nodo y lo selecciona.
  const irA = (target) => {
    if (!target) return;
    if (vista === 'mapa') {
      const posicion = posiciones.get(target.id);
      if (posicion && target.level === 'entity') setEnfoque({ posicion, zoom: 8, sello: Date.now() });
    } else if (vista === 'red' && fgRef.current) {
      fgRef.current.centerAt(target.x, target.y, 800);
      fgRef.current.zoom(2.5, 800);
    }
    setRecorrido(false);
    setClickedNode(target);
    applyHighlight(target);
  };

  const cambiarVista = (nueva) => {
    if (nueva === vista) return;
    // La seleccion por departamento solo existe en el mapa.
    if (clickedNode && clickedNode.level === 'departamento') {
      setClickedNode(null);
      setHighlightNodes(new Set());
      setHighlightLinks(new Set());
    }
    setHoverNode(null);
    setEnfoque(null);
    setInclinado(false);
    setVista(nueva);
  };

  const elegirDepartamento = (nombre) => {
    if (!nombre) {
      clearSelection();
      mapaRef.current?.flyToBounds(limites, { duration: 0.8 });
      return;
    }
    const nodo = { id: `dep-${nombre}`, name: nombre, level: 'departamento' };
    setClickedNode(nodo);
    applyHighlight(nodo);
    const puntos = nodosEntidad.filter(n => n.department === nombre).map(n => posiciones.get(n.id)).filter(Boolean);
    if (puntos.length) {
      const lat = puntos.reduce((a, p) => a + p[0], 0) / puntos.length;
      const lng = puntos.reduce((a, p) => a + p[1], 0) / puntos.length;
      setEnfoque({ posicion: [lat, lng], zoom: 7, sello: Date.now() });
    }
  };

  const acercar = (factor) => {
    if (vista === 'mapa') {
      if (factor > 1) mapaRef.current?.zoomIn(); else mapaRef.current?.zoomOut();
    } else if (fgRef.current) {
      fgRef.current.zoom(fgRef.current.zoom() * factor, 400);
    }
  };

  const verTodo = () => {
    if (vista === 'mapa') mapaRef.current?.flyToBounds(limites, { duration: 0.8 });
    else fgRef.current?.zoomToFit(400, estrecho ? 14 : 40);
  };

  const filteredNodes = entityNodes.filter(n =>
    n.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    n.acronym?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSearch = (node) => {
    setSearchTerm(node.name);
    setSelectedNode(node);
    const targetNode = graphData.nodes.find(n => n.id === String(node.id));
    irA(targetNode);
  };

  const clearSearch = () => {
    setSearchTerm('');
    setSelectedNode(null);
    if (!clickedNode) {
      setHighlightNodes(new Set());
      setHighlightLinks(new Set());
      setHoverNode(null);
    }
    verTodo();
  };

  const conexionesResaltadas = [...highlightLinks].filter(l => l.type === 'data').length;
  const sinUbicacion = nodosEntidad.filter(n => !posiciones.has(n.id)).length;

  // Encaja la red completa en el recuadro al abrir, al cambiar de vista y al girar el celular.
  useEffect(() => {
    if (vista !== 'red' || !tam.w || !graphData.nodes.length) return undefined;
    const t = setTimeout(() => fgRef.current?.zoomToFit(0, estrecho ? 14 : 40), 80);
    return () => clearTimeout(t);
  }, [vista, tam.w, tam.h, estrecho, graphData]);

  if (loading) {
    return (
      <div className="h-[700px] flex items-center justify-center bg-gray-900 rounded-2xl border border-gray-700">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Iniciando Motor de Interconexión...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Selector de vista */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-2 sm:px-4 pt-4">
        <div role="tablist" aria-label="Vista de la red" className="inline-flex rounded-xl border border-slate-700 bg-slate-900/70 p-1">
          {[
            { id: 'red', texto: 'red', Icono: Share2 },
            { id: 'mapa', texto: 'mapa', Icono: MapPin },
            { id: '3d', texto: '3D', Icono: Box },
          ].map(({ id, texto, Icono }) => (
            <button
              key={id}
              role="tab"
              aria-selected={vista === id}
              onClick={() => cambiarVista(id)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 sm:px-4 py-2 text-sm font-semibold transition-all ${
                vista === id ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icono className="h-4 w-4" />
              <span><span className="hidden sm:inline">Ver en </span><span className="capitalize sm:normal-case">{texto}</span></span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => (recorrido ? setRecorrido(false) : setRecorrido(true))}
            aria-pressed={recorrido}
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-all ${
              recorrido ? 'border-amber-400/50 bg-amber-400/15 text-amber-200' : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:text-white'
            }`}
          >
            {recorrido ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {recorrido ? 'Detener' : 'Recorrido'}
          </button>
          {vista === 'mapa' && (
            <button
              onClick={() => setInclinado(v => !v)}
              aria-pressed={inclinado}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-all ${
                inclinado ? 'border-sky-400/50 bg-sky-400/15 text-sky-200' : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="h-4 w-4" /> {inclinado ? 'Vista plana' : 'Inclinar 3D'}
            </button>
          )}
        </div>
        {vista === 'mapa' && (
          <label className="flex items-center gap-2 text-xs text-slate-400">
            Departamento
            <select
              value={clickedNode?.level === 'departamento' ? clickedNode.name : ''}
              onChange={(e) => elegirDepartamento(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            >
              <option value="">Todos</option>
              {departamentos.map(d => (
                <option key={d.nombre} value={d.nombre}>{d.nombre} ({d.total})</option>
              ))}
            </select>
          </label>
        )}
        <p className="text-xs text-slate-500">
          {vista === 'mapa'
            ? 'Haz clic en una entidad, un sector, el núcleo o un departamento para ver sus conexiones.'
            : vista === '3d'
            ? 'Gira la red con el dedo o el ratón. Haz clic en un punto para ver sus conexiones.'
            : 'Haz clic en una entidad, un sector o el núcleo para ver sus conexiones.'}
        </p>
      </div>

      <div ref={contRef} className="relative bg-[#050a18] rounded-2xl border border-gray-700 overflow-hidden group h-[520px] sm:h-[700px]">
        <div className="fondo-radar" aria-hidden="true" />
        {/* Search Bar */}
        <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 w-[calc(100%-1.5rem)] max-w-xs">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar entidad en la red..."
              className="w-full bg-gray-800/90 backdrop-blur-md border border-gray-700 rounded-xl py-2 pl-10 pr-10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setSelectedNode(null); }}
            />
            {searchTerm && (
              <button onClick={clearSearch} className="absolute right-3 top-2.5 text-gray-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            )}
            {searchTerm && filteredNodes.length > 0 && !selectedNode && (
              <div className="absolute mt-2 w-full bg-gray-800 border border-gray-700 rounded-xl overflow-hidden shadow-2xl max-h-60 overflow-y-auto z-20">
                {filteredNodes.slice(0, 6).map(node => (
                  <button
                    key={node.id}
                    onClick={() => handleSearch(node)}
                    className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 transition-colors border-b border-gray-700/50 last:border-0"
                  >
                    <span className="font-bold text-blue-400">{node.acronym || ''}</span> {node.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Stats / Legend */}
        <div className="hidden sm:block absolute bottom-4 left-4 z-10 p-4 bg-gray-900/80 backdrop-blur-md border border-gray-700 rounded-xl text-xs space-y-3 pointer-events-none max-w-[220px]">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-yellow-400 fill-yellow-400" />
            <span className="text-white font-bold">{vista === 'mapa' ? 'Red sobre el territorio' : 'Red Neuronal Estatal'}</span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-amber-400 shadow-[0_0_10px_#FBBF24]"></div>
              <span className="text-gray-300">{vista === 'mapa' ? 'Núcleo (Bogotá D.C.)' : 'Núcleo Central'}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_8px_#10B981]"></div>
              <span className="text-gray-300">{vista === 'mapa' ? 'Sectores (alrededor)' : 'Hubs Sectoriales'}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-blue-400"></div>
              <span className="text-gray-300">{vista === 'mapa' ? 'Entidad (color = sector)' : 'Entidades'}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-0.5 bg-gradient-to-r from-gray-500 to-gray-700 rounded-full"></div>
              <span className="text-gray-300">Interconexión</span>
            </div>
          </div>
          <p className="text-gray-500 text-[10px] pt-1 border-t border-gray-700">
            {rawData.nodes.length} entidades • {rawData.links.length} conexiones • {hubCount} sectores
          </p>
          {vista === 'mapa' && sinUbicacion > 0 && (
            <p className="text-amber-300/80 text-[10px]">{sinUbicacion} sin ubicación registrada no aparecen en el mapa.</p>
          )}
        </div>

        {/* Panel de control de lo seleccionado (en celular va debajo del recuadro) */}
        <PanelControl resumen={resumen} onCerrar={clearSelection} className="hidden md:block absolute top-4 right-4 z-10 w-72" />

        {/* Info Panel */}
        {hoverNode && !clickedNode && (
          <div className="hidden md:block absolute top-4 right-4 z-10 p-5 bg-blue-900/20 backdrop-blur-xl border border-blue-400/30 rounded-2xl w-72 animate-fade-in shadow-[0_0_20px_rgba(59,130,246,0.1)]">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-blue-400 font-bold text-[10px] uppercase tracking-[0.2em]">
                {hoverNode.level === 'root' ? 'Núcleo Central' : hoverNode.level === 'hub' ? 'Sector Estratégico' : 'Entidad'}
              </h4>
              <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></div>
            </div>
            <p className="text-white font-extrabold text-lg leading-tight mb-3">{hoverNode.name}</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {hoverNode.sector && hoverNode.level !== 'hub' && (
                <span className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded-md text-[10px] border border-blue-500/30 font-medium">
                  {hoverNode.sector}
                </span>
              )}
              {hoverNode.acronym && (
                <span className="px-2 py-1 bg-purple-500/20 text-purple-300 rounded-md text-[10px] border border-purple-500/30 font-medium">
                  {hoverNode.acronym}
                </span>
              )}
              {hoverNode.department && (
                <span className="px-2 py-1 bg-slate-500/20 text-slate-200 rounded-md text-[10px] border border-slate-500/30 font-medium">
                  {hoverNode.department}
                </span>
              )}
              {hoverNode.level === 'hub' && (
                <span className="px-2 py-1 bg-emerald-500/20 text-emerald-300 rounded-md text-[10px] border border-emerald-500/30 font-medium">
                  {graphData.nodes.filter(n => n.hubId === hoverNode.id).length} entidades
                </span>
              )}
            </div>
            <div className="pt-4 border-t border-blue-500/20">
              <p className="text-gray-400 text-[11px]">
                {hoverNode.level === 'root'
                  ? `Eje central de interoperabilidad con ${hubCount} sectores estratégicos.`
                  : hoverNode.level === 'hub'
                  ? 'Coordina la interoperabilidad de su sector con el ecosistema nacional.'
                  : !clickedNode && conexionesResaltadas > 0
                  ? `${conexionesResaltadas} conexiones registradas con otras entidades.`
                  : !clickedNode
                  ? 'Sin conexiones registradas con otras entidades.'
                  : clickedNode.id === hoverNode.id
                  ? `${connectedEntities.length} entidades conectadas. El detalle está en la tabla de abajo.`
                  : 'Haz clic para ver sus conexiones.'}
              </p>
            </div>
          </div>
        )}

        {vista === 'mapa' && (
          <MapaConexiones
            nodos={graphData.nodes}
            enlaces={graphData.links}
            posiciones={posiciones}
            limites={limites}
            estrecho={estrecho}
            inclinado={inclinado}
            departamentos={departamentos}
            onDepartamento={elegirDepartamento}
            nodosResaltados={highlightNodes}
            enlacesResaltados={highlightLinks}
            seleccion={clickedNode}
            enfoque={enfoque}
            mapaRef={mapaRef}
            onSeleccionar={handleNodeClick}
            onPasar={handleNodeHover}
          />
        )}

        {vista === '3d' && tam.w > 0 && (
          <Suspense fallback={<p className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">Cargando vista 3D...</p>}>
            <Red3D
              nodos={graphData.nodes}
              enlaces={graphData.links}
              ancho={tam.w}
              alto={tam.h}
              estrecho={estrecho}
              idsResaltados={idsResaltados}
              seleccionId={clickedNode?.id}
              onSeleccionar={(id) => handleNodeClick(graphData.nodes.find(n => n.id === id))}
              onPasar={(id) => handleNodeHover(id ? graphData.nodes.find(n => n.id === id) : null)}
            />
          </Suspense>
        )}

        {/* Neural Graph */}
        {vista === 'red' && tam.w > 0 && <ForceGraph2D
          ref={fgRef}
          width={tam.w}
          height={tam.h}
          graphData={graphData}
          backgroundColor="rgba(0,0,0,0)"
          autoPauseRedraw={false}
          linkVisibility={() => redLista}
          nodeRelSize={6}
          warmupTicks={0}
          cooldownTicks={0}
          enableNodeDrag={false}
          enableZoomInteraction={true}
          enablePanInteraction={true}
          linkColor={link => {
            if (highlightLinks.size && !highlightLinks.has(link)) return 'rgba(100,116,139,0.04)';
            if (link.type === 'structural') {
              const src = typeof link.source === 'object' ? link.source : graphData.nodes.find(n => n.id === link.source);
              if (src && src.level === 'root') return 'rgba(251,191,36,0.35)';
              return 'rgba(148,163,184,0.22)';
            }
            return highlightLinks.has(link) ? '#60A5FA' : 'rgba(59,130,246,0.12)';
          }}
          linkWidth={link => {
            if (highlightLinks.has(link)) return 3;
            return link.type === 'structural' ? 1.5 : 1;
          }}
          linkDirectionalParticles={link => link.type === 'data' ? 3 : 0}
          linkDirectionalParticleWidth={link => highlightLinks.has(link) ? 3 : 1.5}
          linkDirectionalParticleSpeed={0.008}
          linkDirectionalParticleColor={() => '#60A5FA'}
          onNodeHover={handleNodeHover}
          onLinkHover={handleLinkHover}
          onNodeClick={handleNodeClick}
          nodeCanvasObject={(node, ctx, globalScale) => {
            const isHighlighted = highlightNodes.has(node);
            const isDimmed = highlightNodes.size && !isHighlighted;
            const isClicked = clickedNode && clickedNode.id === node.id;

            // Entrada en cascada: nucleo, luego sectores, luego entidades.
            const seg = (performance.now() - inicioRedRef.current) / 1000;
            const orden = node.index || 0;
            const retraso = node.level === 'root' ? 0 : node.level === 'hub' ? 0.35 + (orden % 15) * 0.03 : 0.85 + (orden % 25) * 0.022;
            const alfa = Math.max(0, Math.min(1, (seg - retraso) / 0.45));
            if (alfa <= 0) return;
            ctx.globalAlpha = alfa;

            if (node.level === 'root') {
              const r = 16 / globalScale;
              // ondas que salen del nucleo
              if (!isDimmed) {
                [0, 0.5].forEach(desfase => {
                  const fase = (performance.now() / 2600 + desfase) % 1;
                  ctx.beginPath();
                  ctx.arc(node.x, node.y, r * (1.5 + fase * 3), 0, 2 * Math.PI);
                  ctx.strokeStyle = hexWithAlpha(ROOT_COLOR, (1 - fase) * 150);
                  ctx.lineWidth = 1.5 / globalScale;
                  ctx.stroke();
                });
              }
              // outer glow ring
              ctx.beginPath();
              ctx.arc(node.x, node.y, r + 8, 0, 2 * Math.PI);
              ctx.fillStyle = isDimmed ? hexWithAlpha(ROOT_COLOR, 15) : hexWithAlpha(ROOT_COLOR, 50);
              ctx.fill();
              // core
              ctx.beginPath();
              ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
              ctx.fillStyle = isDimmed ? hexWithAlpha(ROOT_COLOR, 80) : ROOT_COLOR;
              ctx.shadowBlur = isHighlighted ? 30 : 14;
              ctx.shadowColor = ROOT_COLOR;
              ctx.fill();
              ctx.shadowBlur = 0;
              // click ring
              if (isClicked) {
                ctx.beginPath();
                ctx.arc(node.x, node.y, r + 14, 0, 2 * Math.PI);
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 2 / globalScale;
                ctx.stroke();
              }
              if (globalScale > 0.5) {
                ctx.font = `bold ${13 / globalScale}px Inter, system-ui, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = isDimmed ? 'rgba(255,255,255,0.35)' : '#FFF';
                ctx.fillText(tr(node.name), node.x, node.y + r + 10);
              }
            } else if (node.level === 'hub') {
              const r = (7 + node.val * 0.35) / globalScale;
              const color = node.color || '#10B981';
              // outer ring
              ctx.beginPath();
              ctx.arc(node.x, node.y, r + 5, 0, 2 * Math.PI);
              ctx.fillStyle = isDimmed ? hexWithAlpha(color, 12) : hexWithAlpha(color, 45);
              ctx.fill();
              // core
              ctx.beginPath();
              ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
              ctx.fillStyle = isDimmed ? hexWithAlpha(color, 70) : color;
              ctx.shadowBlur = isHighlighted ? 22 : 10;
              ctx.shadowColor = color;
              ctx.fill();
              ctx.shadowBlur = 0;
              // click ring
              if (isClicked) {
                ctx.beginPath();
                ctx.arc(node.x, node.y, r + 10, 0, 2 * Math.PI);
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 2 / globalScale;
                ctx.stroke();
              }
              if (globalScale > 0.6) {
                ctx.font = `bold ${11 / globalScale}px Inter, system-ui, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = isDimmed ? 'rgba(255,255,255,0.35)' : '#FFF';
                ctx.fillText(tr(node.name), node.x, node.y + r + 9);
              }
            } else {
              const r = (3.5 + (node.val || 2) * 1.2) / globalScale;
              const color = node.color || '#3B82F6';
              ctx.beginPath();
              ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
              ctx.fillStyle = isDimmed ? hexWithAlpha(color, 45) : color;
              ctx.shadowBlur = isHighlighted ? 14 : 5;
              ctx.shadowColor = color;
              ctx.fill();
              ctx.shadowBlur = 0;
              // click ring
              if (isClicked) {
                ctx.beginPath();
                ctx.arc(node.x, node.y, r + 7, 0, 2 * Math.PI);
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 1.5 / globalScale;
                ctx.stroke();
              }

              if ((globalScale > 1.6 || isHighlighted) && node.acronym) {
                ctx.font = `bold ${9 / globalScale}px Inter, system-ui, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = isDimmed ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.85)';
                ctx.fillText(node.acronym, node.x, node.y + r + 5);
              }
            }
            ctx.globalAlpha = 1;
          }}
        />}

        {/* Navigation Controls */}
        <div className={`absolute bottom-3 left-3 sm:bottom-4 sm:left-auto sm:right-4 z-10 flex-row sm:flex-col gap-2 ${vista === '3d' || inclinado ? 'hidden' : 'flex'}`}>
          <button onClick={() => acercar(1.5)} aria-label="Acercar" className="p-2 bg-gray-800/80 border border-gray-700 rounded-xl text-gray-400 hover:text-white hover:bg-gray-700 transition-all">
            <ZoomIn className="h-5 w-5" />
          </button>
          <button onClick={() => acercar(0.7)} aria-label="Alejar" className="p-2 bg-gray-800/80 border border-gray-700 rounded-xl text-gray-400 hover:text-white hover:bg-gray-700 transition-all">
            <ZoomOut className="h-5 w-5" />
          </button>
          <button onClick={verTodo} aria-label="Ver todo" className="p-2 bg-gray-800/80 border border-gray-700 rounded-xl text-gray-400 hover:text-white hover:bg-gray-700 transition-all">
            <Maximize2 className="h-5 w-5" />
          </button>
        </div>
      </div>

      <PanelControl resumen={resumen} onCerrar={clearSelection} className="md:hidden mx-2" />

      {/* Connected Entities Table */}
      {clickedNode && (
        <div className="rounded-2xl border border-slate-700/60 bg-slate-800/60 overflow-hidden animate-fade-in">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/60 bg-slate-900/40">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20">
                <Network className="h-5 w-5 text-blue-400" />
              </div>
              <div>
                <h4 className="text-lg font-semibold text-white">
                  Conexiones de {clickedNode.name}
                </h4>
                <p className="text-xs text-slate-400">
                  {clickedNode.level === 'entity'
                    ? `Entidad del sector ${clickedNode.sector || 'N/A'}`
                    : clickedNode.level === 'hub'
                    ? `Sector ${clickedNode.name}`
                    : clickedNode.level === 'departamento'
                    ? `Departamento · conexiones de sus entidades con las de otros departamentos`
                    : 'Núcleo Central del Estado'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-medium">
                {connectedEntities.length} entidades conectadas
              </span>
              <button
                onClick={clearSelection}
                className="p-2 rounded-lg bg-slate-700/50 border border-slate-600 text-slate-300 hover:text-white hover:bg-slate-600 transition-all"
                title="Cerrar tabla"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {connectedEntities.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="tabla-movil min-w-full text-sm">
                <thead className="bg-slate-900/60 text-slate-400 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3 text-left font-semibold">#</th>
                    <th className="px-5 py-3 text-left font-semibold">Entidad</th>
                    <th className="px-5 py-3 text-left font-semibold">Sigla</th>
                    <th className="px-5 py-3 text-left font-semibold">Sector</th>
                    <th className="px-5 py-3 text-left font-semibold">Departamento</th>
                    <th className="px-5 py-3 text-left font-semibold">Protocolo</th>
                    <th className="px-5 py-3 text-left font-semibold">Conexiones directas</th>
                    <th className="px-5 py-3 text-left font-semibold">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/40">
                  {connectedEntities.map((item, idx) => (
                    <tr
                      key={item.node.id}
                      className="transition hover:bg-slate-700/20"
                    >
                      <td className="px-5 py-3 text-slate-500 tabular-nums">{idx + 1}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: item.node.color || '#3B82F6' }}
                          />
                          <span className="font-medium text-slate-100">{item.node.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-slate-300">
                        {item.node.acronym || <span className="text-slate-500 italic">—</span>}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border"
                          style={{
                            backgroundColor: hexWithAlpha(item.node.color || '#3B82F6', 20),
                            borderColor: hexWithAlpha(item.node.color || '#3B82F6', 60),
                            color: item.node.color || '#60A5FA',
                          }}
                        >
                          {item.node.sector || 'Otros'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-slate-300">{item.node.department || '—'}</td>
                      <td className="px-5 py-3 text-slate-300">{item.protocolos?.length ? item.protocolos.join(', ') : '—'}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1.5">
                          <div className="h-1.5 rounded-full bg-slate-700 w-24 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-blue-400"
                              style={{
                                width: `${Math.min(100, (item.linkCount / Math.max(...connectedEntities.map(e => e.linkCount))) * 100)}%`,
                              }}
                            />
                          </div>
                          <span className="text-xs text-slate-400 tabular-nums">{item.linkCount}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <button
                          onClick={() => irA(graphData.nodes.find(n => n.id === item.node.id))}
                          className="inline-flex items-center gap-1 text-xs text-blue-300 hover:text-blue-200 transition-colors"
                        >
                          {vista === 'mapa' ? 'Ver en mapa' : 'Ver en red'} <ArrowUpRight className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-5 py-8 text-center">
              <Network className="h-10 w-10 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400 text-sm">
                {clickedNode.level === 'entity'
                  ? 'Esta entidad no tiene conexiones de interoperabilidad directas registradas.'
                  : clickedNode.level === 'hub'
                  ? 'Este sector no tiene conexiones de datos directas en la red.'
                  : clickedNode.level === 'departamento'
                  ? 'Las entidades de este departamento no tienen conexiones registradas con otros departamentos.'
                  : 'Selecciona una entidad o sector en la red para ver sus conexiones.'}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
