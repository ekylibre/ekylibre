// Registries of the map widgets, shared with the plugins as
// window.visualization and window.mapeditor (see legacy_globals.js): layer
// classes of visualizations (visualization.Simple…) and of map editors
// (mapeditor.Categories…), and the layer types registered by name
// (registerLayerType), available as soon as the layer modules load.
function registry() {
    return {
        layerTypes: {},
        registerLayerType(name, klass) {
            this.layerTypes[name] = klass;
            return klass;
        },
    };
}

export const visualization = registry();
export const mapeditor = registry();
