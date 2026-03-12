import { ref, inject } from 'vue';
import vjmap, { Map, Draw, Control, Popup } from 'vjmap'
import { useAppStore } from '~/store/app'
import { dialog } from '~/lib/dialog';
import DataDisplay from '~/views/Dialog/dataDisplay.vue'
import { getMapSnapPoints } from './snap';
import { ElMessageBox, ElMessage } from 'element-plus'
import { join } from 'path/posix';
import textData from '~/views/Dialog/textData.vue'
import { drawJsonUpdateMapVersion } from './mapCompose';
import { showError } from '~/utils/ui';
import { i18n } from '~/i18n';
// 具体文档查看绘图工具 https://vjmap.com/guide/draw.html
// 如果要自定义绘图工具的界面风格，请参考示例 https://vjmap.com/demo/#/demo/map/draw/02drawCustomToolbar
function getAddControls() {
    return [
        {
            id: "editMode",
            title: i18n.global.t('drawtool.editModeTitle'),
            style: {
                'background-size': '70% 70%',
                'background-repeat': 'no-repeat',
                "background-image": `url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAAAjRJREFUWEftl79vEzEUx7/vKgYkpt51okjB/bEgITIhIQa6sTG1fwBiYGJEzWUgDFzCCAsTiDmdYClbu/CjbCDKFO4iwUbuxMRQpX7IEKfOKSmp7dKFm04n+z6fZz/bz4QTfuiE+RgRmBXxPQLfAmjeWox5O8+aK+X+cwvri9+/tDrl70OBP3A0rMG64xiBUMRPAdwk4KMEHhVp8kw3HwqEIs4AVEjKlV63te0sMvhBtBC3mbEK4A2AiwDOMNAo0uS+amIKsPqQp4m3vDDhdKp/Xe7PnCMZtAG+wExrRfZg49gEDDjMiMNK7TICegfG2zxLrhyLwAGcdlW0amS1hM41Al730uSqdwETzoFcg6RVndxKQr8T841e1nzpVaAMLzrNzyr68grT8+81CSfBywIm3JuALdyLwFHhkagt9yXv/ei2us4CR4UrYCji9wDm8jQ57yRgAx8IjGx4VqvAFu5FwAXuLOAKdxYIRfwTwGlza/3bOi+fqqGI7XIgqqxf4yDYAuEOGI+1xCCTf9cR5U1m3JFuLRCK2kOA7gYkl/blTJWI2yZgGrjTFEQi/sBAH4TnYKqCcAnM1Wkj17JWIxAu18+iz99KQ1oAvMkcvFCFxbQVlJXA7GJjnuTeVwA7DGyS5Fd5t7kzLdRsZyVgA5rU57/AISNQ/6TqN99luTkVw70E6ORpsjRyGkaifpvBT3zO96R/jS3JDrZUx6vZoRHQLoM39KVkZAT+ReTjGN5uQbYB/AIsAwI/ngOVawAAAABJRU5ErkJggg==')`
            },
            isCheckbox: true,
            checked: true,
            onActivate: async (ctx: any) => {
                if (ctx.api.getMode() != "static") {
                    ctx.api.changeMode("static"); // 非编辑模式
                } else {
                    ctx.api.changeMode("simple_select"); // 编辑模式
                }
            }
        },
        {
            id: "drawText",
            title: i18n.global.t('drawtool.drawTextTitle'),
            style: {
                'background-size': '70% 70%',
                'background-repeat': 'no-repeat',
                "background-image": `url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAAARdJREFUWEftls0NgkAQRmfQAoxQAKAnPdqAVmEHamIDiGeRBkzUDqxCG/CoJ4UtAIwFKGMwMfGPdTeGGJPlyEy+fft2woLw4wd/vD4ogBcD5eqghmeY5HE0VID+YTfe3me/AOjWYAmIzTwAgGgVh+OWEAAmyUPjOyDStGX6XrhXFiBi/opnQrddSutx4HGH2TCd5hX2LwDKljtDhA5pVH8emGcbogaug53ghgjmh9DrcmcgLRoVpxHt/fWnQRQF4GV+9SGSAcjajAJQBpQBZUAZUAb+y0DJdMwigHm72d79kp0A2JH57NNVfqtLGdBtN4Q7gIxFWBx4Vi4Ahj3sESVtXjiitoiC0TQXANFQmT6pI5AJFu1VABcOS7Ehjp+0JQAAAABJRU5ErkJggg==')`
            },
             onActivate: async (ctx: any) => {
                let draw = ctx.api;
                let map = ctx.map;
                let res = await dialog({
                    is: textData,
                    showBtn: false,
                })
                if (res && res.cancel) return;
                const text = res.text;
                if (!text) return
                const isInputSize = res.isInputSize;
                const isInputAngle = res.isInputAngle;

                let feature = { type: 'Point', coordinates: [0, 0] };
                let featureIds = draw.add(feature);
                let featureId = featureIds[0];
                // 设置文本内容
                draw.setFeatureProperty(featureId, "symbol", true); // 设置为文字符号
                draw.setFeatureProperty(featureId, "text", text);
                draw.setFeatureProperty(featureId, "color", vjmap.randomColor());
                // 移动位置
                let textPoint = await vjmap.Draw.actionDrawPoint(map, {
                    updatecoordinate: (e: any) => {
                        if (!e.lnglat) return;
                        let feature = draw.get(featureId);
                        // 修改坐标
                        feature.geometry.coordinates =  e.lnglat;
                        draw.delete(featureId);
                        draw.add(feature)
                    }
                });
                if (textPoint.cancel) {
                    draw.delete(featureId);
                    return ;// 取消操作
                }

                // 拉线设置文字高度,按回车或ESC可取消
                // 下面获取文字大小
                // 可以做一条辅助线显示
                let startPoint = draw.get(featureId).geometry.coordinates;
                let endPoint = startPoint;
                let tempLine = new vjmap.Polyline({
                    data: [startPoint, endPoint],
                    lineColor: 'yellow',
                    lineWidth: 1,
                    lineDasharray:[2,2]
                });
                tempLine.addTo(map);

                let size = 22;
                if (isInputSize) {
                    let sizePoint = await vjmap.Draw.actionDrawPoint(map, {
                        updatecoordinate: (e: any) => {
                            if (!e.lnglat) return;
                            endPoint = e.lnglat;
                            // 修改临时线坐标
                            tempLine.setData([startPoint, endPoint])
                        }
                    });
                    
                    if (!sizePoint.cancel) {
                        // 如果不是取消
                        const co = map.fromLngLat(endPoint);
                        let dist = co.distanceTo(map.fromLngLat(startPoint));
                        let len = map.geoToPixelLength(dist, map.getZoom());
                        size = Math.round(len * 2);
                    }
                }
                
                // 为了使文字随缩放级别缩放，每个级别的字体大小都要设置下
                let zoom = Math.round(map.getZoom());
                for(let i = 1; i <= 24; i++) {
                    // 设置文字高度
                    let textSize = Math.pow(2, i - zoom) * size;
                    if (textSize > 150) textSize = 150;
                    draw.setFeatureProperty(featureId, "text_size_zoom" + i, textSize);
                }


                if (isInputAngle) {
                    // 拉线设置文字旋转角度,按回车或ESC可取消
                    // 设置文字旋转角度
                    tempLine.setData([startPoint, startPoint])
                    let anglePoint = await vjmap.Draw.actionDrawPoint(map, {
                        updatecoordinate: (e: any) => {
                            if (!e.lnglat) return;
                            endPoint = e.lnglat;
                            // 修改临时线坐标
                            tempLine.setData([startPoint, endPoint])
                        }
                    });
                    if (!anglePoint.cancel) {
                        //  如果不是取消
                        let angle = -map.fromLngLat(endPoint).angleTo(map.fromLngLat(startPoint)) * 180.0 / Math.PI;
                        // 设置文字旋转角度
                        draw.setFeatureProperty(featureId, "text_rotate",angle);
                    }
                }
                tempLine.remove(); // 辅助绘制完成，删除
            }
    
        },
        {
            id: "SaveJson",
            title: i18n.global.t('drawtool.saveDataTitle'),
            style: {
                'background-size': '90% 90%',
                'background-repeat': 'no-repeat',
                "background-image": `url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAAAUBJREFUWEftl18SwTAQxvM5Ag6gTsIhePLGIZQHvOAQXMAl9CQ4AI7QNduRDtU0G5P6M9O8dKbdZH/Z/bLZQn154Mv+VQXwuxGoB+EQSg3e0QgB0fWwXEjm5kag2Rp3qFbbSxYw2ZBScwlELkAjCPcK6CCOu9qBBnp8l+f8EVwCYQU4n9YRO2q0J8TPy2FZqBttl4JbIlEaABH6AO0YpCgSzgBSXXCk6sG0Z4MoFYBhUwii6HJcpZrSGxEDSHeetUtPVAXw9xHgXLroQNcPbxrIFhgbjC5Y/gGIkspoHEASqdIApKW4VACTHjjv2TvDewp4Z/q2fErD/Zh9DiBHBFxqPwJQpEHvAO82JC/NjEslTPpBYGM76y7fiWh0Pa622TnG7iZRLzBzcWKyBdFCV0YxgA/HkjV+979AQu/DporADW28gzByvbLmAAAAAElFTkSuQmCC')`
            },
             onActivate: async (ctx: any) => {
                let entsJson = ctx.api.getAll();
                if (!entsJson || entsJson.features.length == 0) {
                    showError(i18n.global.t('drawtool.pleaseDrawFirst'))
                    return;
                }
                ElMessageBox.confirm(
                    i18n.global.t('drawtool.saveConfirmMsg'),
                    i18n.global.t('common.tip'),
                    {
                        confirmButtonText: i18n.global.t('common.yes'),
                        cancelButtonText: i18n.global.t('common.no'),
                        type: 'info',
                    }
                )
                .then(() => {
                    // 把绘制的json保存至localstroge,下次打开地图时将自动加载
                    // 转成地理坐标
                    entsJson = ctx.map.fromLngLat(entsJson);
                    let svc = ctx.map.getService();
                    let curParam = svc.currentMapParam() || {};
                    // 用地图的mapid和版本号和工作区名称做为key值，把数据保存起来，这里演示只是做数据保存到了localStorage,实际中请保存至后台数据库中
                    let key = `map_drawdata_${curParam.mapid}_${curParam.version}${svc.getCurWorkspaceName()}`;
                    window.localStorage.setItem(key, JSON.stringify(entsJson));
                    ElMessage({
                        type: 'success',
                        message: i18n.global.t('drawtool.saveSuccess'),
                    })
                })
                .catch(async () => {
                  // 根据json数据后台更新dwg文件更新成新版本
                  // 转成地理坐标
                  entsJson = ctx.map.fromLngLat(entsJson);
                  let res = await drawJsonUpdateMapVersion(ctx.map, entsJson);
                  ctx.api.deleteAll();//更新完了，删除之前绘制的
                  ctx.map.fire("removeDrawbar");//把控件关了
                })

                
            }
    
        },
        {
            id: "viewJson",
            title: i18n.global.t('drawtool.viewDataTitle'),
            style: {
                'background-size': '70% 70%',
                'background-repeat': 'no-repeat',
                "background-image": `url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAAAlxJREFUWEftlz1oE2EYx//PW10EIb2LiIu9XMWhOCiIDi7p6OTUqqOLHxWhIkpzEdKAuRRFLIifi6PaDuLkIjSLQ0HQQR2EvjndxN41ILio7yNvegkhvbTkuJAOuek+3ud5fu//ng9eQp8v6nN8bF8AYzR/h5Q6ykSVQLrFOEoZtlMg5iwL8T5YKV2P8hGpgGk7DwFcqhswV/xqeTwOgJnJLYEoG9o+8qU71e6nE0CNgXmhVOUv4NW8OS8OQMqasXYAlhIiS8C0L93UlgBpa0ZLtsRAMZDubJzA7TaG7cwSUCClxle9uUrr9w0KDAAGCvRdAdPOTwH8oBdVANBlX5Z0j2leG6rAsJ3nBJxh8NVAlueTKcPcNIHuMfAikO7ZSIBQ+tMALuoFQuHIT8/9mATAHss5rAQ+hL4ek1IvG/2gqYBpOxwuCBi4n1QTamwgbEZXABj6nS/deuwogB9QfMr3ystJ7L7hw7RyxyHoNYC9kQCaUADHGDgJ4Lsv3ZFEAWznG4D9BLxRwHJjwnZOQqbJoFpaTALCyOQniHhh0yRsStXvMtyqEe0+eC396+vdVQ3ceq+fh0dzJ9ZWyu96Ng1NO7cAiDFflg7pIKad/wSoL74sTxoHcmOk6HNUA0tsHGtHYOwKqu4NDWBknNsg/NYlmx5x9vEQbgLilS9vvW1VITGAuAk5AOhKgZRVSA2JP2u9mIb/1M7hmlesbToNw+R6QoTz6wt5UWd5nP+/XjU0UffCeBpU3QvtfjqejBoHExB5vnTPxQNwnoHZ6vpgEidYXJvtezaMu6Nu7f4DQEiSMKKKj/QAAAAASUVORK5CYII=')`
            },
             onActivate: async (ctx: any) => {
                let entsJson = ctx.api.getSelectedIds().length == 0 ? ctx.api.getAll() : ctx.api.getSelected(); // 如果没有选择，则查看全部的
                // 转成地理坐标
                entsJson = ctx.map.fromLngLat(entsJson);
                await dialog({
                    is: DataDisplay,
                    props: {
                        map: ctx.map,
                        dataValue: JSON.stringify(entsJson, null, 4)
                    },
                    showBtn: false,
                })
              
            }
    
        }
    ]
}

// 加载数据
const loadData = (map: Map, drawTool: any) => {
    // 用地图的mapid和版本号做为key值, 这里演示只是从localStorage去加载,实际中请从后台去请求数据加载
    let curParam = map.getService().currentMapParam() || {};
    let key = `map_drawdata_${curParam.mapid}_${curParam.version}`;
    let data = window.localStorage.getItem(key);
    if (data && data != "") {
        try {
            data = JSON.parse(data);
            drawTool.set(map.toLngLat(data));
        } catch (error) {
            console.log(error)
        }
    }
}
export function useDrawTool(map: Map) {
    const app = useAppStore();
    
    let drawTool: any;
    let snapObj: any = {}; // 设置的捕捉的实体
    let popup: Popup;
    // 创建完后修改颜色，创建完后，用随机数生成一个颜色，如果要自定义颜色，可以把随机数修改成自己的颜色
    const drawCreateEvt = (e: any) =>{
        if (!drawTool) return;
        let color = vjmap.randomColor();
        for(let i = 0; i <  e.features.length; i++) {
            let id = e.features[i].id;
            if (!drawTool.get(id)) continue;
            drawTool.setFeatureProperty(id, "color", color);
            drawTool.setFeatureProperty(id, "hoverPointer", true); // 允许非编辑模式下高亮
        }
    };

     // 非编辑模式下，鼠标悬浮时，显示信息提示内容
    const drawStaticMouseEnter = (e: any) =>{
        if (e.event.featureTarget) {
            if (!popup) {
                popup = new vjmap.Popup({
                    closeButton: false
                });
            }
            popup.setLngLat(e.event.lngLat);
            popup.setHTML(JSON.stringify(e.event.featureTarget.properties, null, 4));
            popup.addTo(map);
        }
    }

    const drawStaticMouseLeave = (e: any) =>{
        if (popup) popup.remove();
    }

    const removeDrawbar = () => {
        showHideDrawTool();
    }
   
   
    const showHideDrawTool = (isHide?: boolean) => {
        
        if (drawTool || isHide) {
            if (isHide && !drawTool) return;
            map.removeControl(drawTool);
            map.off("draw.create", drawCreateEvt);
            map.off("removeDrawbar", removeDrawbar);
            map.off("draw.static.mouseenter", drawStaticMouseEnter);
            map.off("draw.static.mouseleave", drawStaticMouseLeave);
            drawTool = undefined;
        } else {
            let tool = new (Draw.Tool as any)({
                addControls: getAddControls(),
                api: {
                    getSnapFeatures: snapObj //要捕捉的数据项在后面，通过属性features赋值
                }
            });
            map.addControl(tool, 'top-left');
            drawTool = tool;
            // 监听创建事件，创建完后，用随机数生成一个颜色，如果要自定义颜色，可以把随机数修改成自己的颜色
            map.on("draw.create", drawCreateEvt);
            map.on("removeDrawbar", removeDrawbar);
            map.on("draw.static.mouseenter", drawStaticMouseEnter);
            map.on("draw.static.mouseleave", drawStaticMouseLeave);
            /* 也可响应点击事件
            map.on("draw.static.click", e => {
                alert(`您点击了id为：${e.event.featureTarget.properties.id} 的实体`)
            });*/
            loadData(map, drawTool);
        }
        getSnapFeatures();
    }
    let hasSnapQuery = false;
    const getSnapFeatures = async () => {
        if (!hasSnapQuery && app.snapQueryLimit > 0) {
            hasSnapQuery = true;
            snapObj.features = []
            getMapSnapPoints(map, snapObj);
        }
    }

    return {
        showHideDrawTool
    }
}