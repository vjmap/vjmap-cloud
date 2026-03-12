import vjmap, { Map } from "vjmap";
import { i18n } from "~/i18n";

const t = (key: string) => i18n.global.t(key) as string;

export const showMapSearchResult = (map: Map, results: any[]) => {
  if (results.length == 0) return;
  let geoDatas = [];
  for (let i = 0; i < results.length; i++) {
    const item = results[i];
    if (item.min_x == item.max_x && item.min_y == item.max_y) continue;
    const pts = [
      [item.min_x, item.min_y],
      [item.min_x, item.max_y],
      [item.max_x, item.max_y],
      [item.max_x, item.min_y],
    ];
    pts.push(pts[0]);

    geoDatas.push({
      points: map.toLngLat(pts.map((p: any) => vjmap.geoPoint(p))),
    });
  }
  let antPathAnimateLine = vjmap.createAntPathAnimateLineLayer(map, geoDatas, {
    fillColor1: "#f00",
    fillColor2: "#0f0",
    canvasWidth: 128,
    canvasHeight: 32,
    frameCount: 4,
    lineWidth: 2,
    lineOpacity: 0.6,
  });
  // @ts-ignore
  map._antPathAnimateLine = antPathAnimateLine;
};

export const addMapSearchResultButton = (map: Map) => {
  let mousePositionControl = new vjmap.MousePositionControl({
    showZoom: true,
  });
  map.addControl(mousePositionControl, "bottom-right");
  let options: any = {};
  options.buttons = [
    {
      id: "zoomFit",
      title: t("mapSearchResult.openInNew"),
      style: {
        "background-image": `url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAAALNJREFUWEftltENgCAMRGEwJtBRdAZ1Bh1FJ2AwTIwkBqw56EcxKd+lHK9Ne9YIHyv8vlEBGQE/HBNVFrd1C1Kykhy5gHEPpIC1h0rmC3LQAoKdUyEsAjZc+VzyCVJAGoig/4qJVH4g4G5CFDdKJjZmmhdqKvSRmjgVoASUgBJQAu0RoJZGzZx/3oGXEbW32QJul/QDPxD9nLQle0OO2jSeKZW25dxmK73f3hwo/QE3XpzACTqIZiEG/iYrAAAAAElFTkSuQmCC')`,
        "background-size": "80% 80%",
      },
      onActivate: (ctx: any) => {
        let svc = map.getService();
        let mapopenway = vjmap.MapOpenWay.GeomRender;
        let workspace = "";
        if (svc.getCurWorkspaceName()) {
            workspace = `&workspace=${svc.getCurWorkspaceName()}`
        }
        let param = svc.currentMapParam() ?? {};
        let ceneter = map.getCenter();
        let zoom = map.getZoom();   
        let bearing = map.getBearing();
        let pitch = map.getPitch();
        // @ts-ignore
        let layer = map._curLayer || "";
        let url = `/map/${param.mapid}?version=${param.version}&mapopenway=${mapopenway}&vector=false${workspace}&lat=${ceneter.lat.toFixed(10)}&lng=${ceneter.lng.toFixed(10)}&zoom=${zoom}&bearing=${bearing}&pitch=${pitch}&layer=${layer}`
        const currentUrl = window.location.href;
        const formattedCurrentUrl = currentUrl.endsWith('/') ? currentUrl.slice(0, -1) : currentUrl;
        const newUrl = formattedCurrentUrl + url;
        window.open(newUrl, '_blank');
      },
    },
    { 
      id: "zoomFit",
      title: t("mapSearchResult.toggleMarker"),
      style: {
        "background-image": `url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAAAdRJREFUWEftloFNA0EMBJ1KgEqASoBKgEqASoBKgEogI91Gjn/v/x6EIlBOipTk/PZ6vbZ/Ewc+mwPHjyOAf8HAaUS8f1dLaxm4jojziLiICALn89J+PG3v+T4EahTA7db53cosb0aALAEg0+cS+DEiXluGyhI2+Dh2zubYmANQg8PA/SALD6VMsAHwyekByMHJkizqIeOriPhoGUoDsuMe9qQVC8IB4IG35gWnlyUy4MiwihCg2Fbx4Uu2k3I4AKAmiMu8MgOtOFdXLIEgIZjYgawAstrJptKqbAiMo0w3z9KmS6ztaSkDyNQ7weEc6l0AgOTnHbM5uV0psqEMeqLT/Vw3qHyOPUCKwZ0gewCcmEYAwBBMOcVbhmsJ1DYuSwmwVwIy/GyicMPHMjwnwuok93UFyJ2GjwPY1ZcTi+rkWqq2oZZO3hMu+25rOwB50Ez6tqk9Tzi1orPlTsH5PhFnbxSrp7Xrqyg12QB70paTG8Uqiw3On3PLKIPAdmi9Njrq+u615eJLqZv71FsLSCMVOw7rmDbMpxt8iYHspK5Xsxwnfw2t76UXkuqV7FjB0kDeiLCBDnhZsbvfoV4LoPoQgKH3v98AMFKKWZufMnAE8PcZ+AKsh4Uh6Rue2QAAAABJRU5ErkJggg==')`,
        "background-size": "80% 80%",
      },
      isCheckbox: true,
      checked: true,
      onActivate: (ctx: any, e: any) => {
        // @ts-ignore
        if (!map._antPathAnimateLine) return;
        // @ts-ignore
        if (!map._antPathAnimateLineHide) {
            // @ts-ignore
            map._antPathAnimateLine.stopAnimation();
            // @ts-ignore
            map.hideSource(map._antPathAnimateLine.sourceId);
            // @ts-ignore
            map._antPathAnimateLineHide = true;
        } else {
            // @ts-ignore
            map._antPathAnimateLine.startAnimation();
            // @ts-ignore
            map.showSource(map._antPathAnimateLine.sourceId);
            // @ts-ignore
            map._antPathAnimateLineHide = false;
        }
      },
    }
  ];

  let btnGroupCtrl = new vjmap.ButtonGroupControl(options);
  map.addControl(btnGroupCtrl, "top-right");
};
