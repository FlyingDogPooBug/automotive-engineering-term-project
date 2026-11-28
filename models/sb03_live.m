function lab = sb03_live(mode)
% Live observer of two original Simulink models. Open with sb03_live.
% The optional recording callback receives only frames drawn by this window.
if nargin==0, mode='ratio'; end
folder=fileparts(mfilename('fullpath'));
addpath(folder);
navy=[.075 .14 .23]; blue=[.015 .29 .65]; teal=[.025 .46 .40];
gray=[.29 .36 .43]; pale=[.88 .91 .94]; white=[1 1 1];
font='Malgun Gothic';
fig=figure('Name','성북03 | Simulink 재출발 시험','NumberTitle','off', ...
    'MenuBar','none','ToolBar','none','DockControls','off','Resize','off', ...
    'IntegerHandle','off','Color',white,'Units','pixels','Position',[80 80 1040 585], ...
    'CloseRequestFcn',@closeLab);
movegui(fig,'center');
set(fig,'DefaultUicontrolFontName',font,'DefaultAxesFontName',font);
titleUI=label(fig,[22 540 590 34],'성북03   오르막 재출발 시험',24,navy,'bold');
modelUI=label(fig,[635 547 382 23],'',11,gray,'normal');modelUI.HorizontalAlignment='right';
panel=uipanel(fig,'Units','pixels','Position',[22 72 236 455],'BackgroundColor',[.952 .966 .981], ...
    'BorderType','none','FontName',font);
pbg=panel.BackgroundColor;
label(panel,[14 415 220 30],'시험 조건',18,navy,'bold');
modeUI=control(367,'시험',{'감속비 비교','속도 보정 비교'},@switchMode);
loadUI=control(318,'승객',{'0명','3명','6명','7명','11명','12명'},@updateDetails);
gradeUI=control(269,'경사',{'9.8%','10.3%','11.3%','11.8%','12.3%','12.8%','20.0%'},@updateDetails);
ratioUI=control(220,'감속비',{'12 : 1','16 : 1','18 : 1','19 : 1','19.2 : 1','20 : 1'},@updateDetails);
gainUI=control(171,'차속 보정',{'꺼짐','켜짐'},@updateDetails);
detailsUI=label(panel,[15 74 209 84],'',13,gray,'normal');
button=uicontrol(panel,'Style','pushbutton','Units','pixels','Position',[14 17 207 46], ...
    'String','Simulink 실행','FontSize',16,'FontWeight','bold','FontName',font, ...
    'ForegroundColor',white,'BackgroundColor',blue,'Callback',@runNow);
roadTitle=label(fig,[280 495 300 30],'정류장 출발 위치',17,navy,'bold'); %#ok<NASGU>
distanceUI=label(fig,[614 495 401 30],'수평 이동   0.00 m',16,teal,'bold');
distanceUI.HorizontalAlignment='right';
road=axes(fig,'Units','pixels','Position',[277 337 735 151],'Color','none','Visible','off', ...
    'XLim',[-5.5 36],'YLim',[-2.05 6.4],'XLimMode','manual','YLimMode','manual');
hold(road,'on'); road.Clipping='off';
titleSpeed=label(fig,[280 303 188 31],'차속',17,navy,'bold'); %#ok<NASGU>
legendUI=label(fig,[467 304 547 26],'',12,blue,'bold');legendUI.HorizontalAlignment='right';
speed=axes(fig,'Units','pixels','Position',[331 116 664 172],'FontSize',12, ...
    'FontName',font,'XColor',gray,'YColor',gray,'Box','off','YLim',[-1.1 21], ...
    'XLim',[0 10],'XTick',0:2:10,'YTick',[0 5 10 15 20],'TickDir','out', ...
    'TickLength',[.007 .007],'GridAlpha',.12,'GridColor',gray,'XGrid','on','YGrid','on');
hold(speed,'on');
xlabel(speed,'출발 요청 후 시간 (s)','FontSize',12);
ylabel(speed,'차속 (km/h)','FontSize',12);
yline(speed,10,'--','Color',teal,'LineWidth',1.5);
xline(speed,6,':','Color',[.56 .62 .66],'LineWidth',1.2);
text(speed,.12,10.9,'10 km/h','FontName',font,'FontSize',11,'Color',teal,'FontWeight','bold');
lineOld=animatedline(speed,'Color',[.43 .49 .55],'LineWidth',2.3,'LineStyle','--');
lineNow=animatedline(speed,'Color',blue,'LineWidth',3.6);
dot=plot(speed,0,0,'o','MarkerFaceColor',blue,'MarkerEdgeColor','white','MarkerSize',9,'LineWidth',1);
cursor=xline(speed,0,'-','Color',[.65 .78 .9],'LineWidth',1.1);
readout=uipanel(fig,'Units','pixels','Position',[22 13 995 42],'BorderType','none','BackgroundColor',navy);
clockUI=label(readout,[14 6 187 31],'모델 시간   0.00 s',15,white,'bold');
speedUI=label(readout,[217 6 234 31],'차속   0.0 km/h',15,white,'bold');
messageUI=label(readout,[398 6 584 31],'시험 조건을 고른 뒤 실행하세요',15,white,'normal');
messageUI.HorizontalAlignment='right';
state=struct('busy',false,'mode','','previous',[],'current',[], ...
    'bus',[],'roadBackground',[],'grade',11.8,'mass',6675,'lastT',-1, ...
    'monitor',[],'poster',[],'recording',false,'reach',NaN,'oldIndex',0,'models',{{}});
setMode(mode);
lab=struct('figure',fig,'setMode',@setMode,'setCase',@setCase,'run',@runNow, ...
    'setMonitor',@setMonitor,'close',@closeLab,'result',@getRun, ...
    'refresh',@()drawnow);
setappdata(fig,'SB03LiveActions',lab);

    function txt=label(parent,position,stringValue,pt,color,weight)
        if isprop(parent,'Color'),bg=parent.Color;else,bg=parent.BackgroundColor;end
        txt=uicontrol(parent,'Style','text','Units','pixels','Position',position, ...
            'String',stringValue,'BackgroundColor',bg,'ForegroundColor',color, ...
            'FontName',font,'FontSize',pt,'FontWeight',weight,'HorizontalAlignment','left');
    end

    function handle=control(y,t,options,cb)
        cap=uicontrol(panel,'Style','text','Units','pixels','Position',[14 y+6 84 23], ...
            'String',t,'BackgroundColor',pbg,'ForegroundColor',gray,'FontName',font, ...
            'FontWeight','bold','FontSize',12,'HorizontalAlignment','left'); %#ok<NASGU>
        handle=uicontrol(panel,'Style','popupmenu','Units','pixels','Position',[94 y 127 33], ...
            'String',options,'BackgroundColor',white,'ForegroundColor',navy,'FontName',font, ...
            'FontSize',13,'Callback',cb);
    end

    function setMonitor(fun)
        state.monitor=fun; state.recording=~isempty(fun);
    end

    function run=getRun()
        run=state.current;
    end

    function switchMode(~,~)
        names={'ratio','feedback'}; setMode(names{modeUI.Value});
    end

    function setMode(m)
        state.mode=m; state.previous=[]; state.current=[];
        loadUI.Value=6; gainUI.Value=1;
        if strcmp(m,'ratio')
            modeUI.Value=1; ratioUI.Value=1; gradeUI.Value=4;
            gainUI.Enable='off'; modelUI.String='Simulink   /   sb03_e_minibus.slx';
        else
            modeUI.Value=2; ratioUI.Value=5; gradeUI.Value=6;
            gainUI.Enable='on'; modelUI.String='Simulink   /   sb03_estimate_bench.slx';
        end
        updateDetails();
        resetView();
    end

    function setCase(index)
        if strcmp(state.mode,'ratio')
            choices=[1 5]; ratioUI.Value=choices(index);
        else
            gainUI.Value=index;
        end
        updateDetails();
        if strcmp(state.mode,'ratio'), focus=ratioUI; else, focus=gainUI;end
        focus.BackgroundColor=[.88 .95 .84];
        if isempty(state.current),updateLegend();end
        if isempty(state.current)
            messageUI.String=['선택한 조건    ' caseName() '    /    Simulink 실행'];
        else
            messageUI.String=['조건 변경    ' state.current.name '  →  ' caseName()];
        end
        drawnow;
    end

    function updateDetails(varargin)
        rider=[0 3 6 7 11 12]; grades=[9.8 10.3 11.3 11.8 12.3 12.8 20];
        state.grade=grades(gradeUI.Value);
        state.mass=5775+75*rider(loadUI.Value);
        if strcmp(state.mode,'feedback')
            detailsUI.String={sprintf('차량   %s kg',num2comma(state.mass)), ...
                '제어기 추정','5,775 kg  /  9.8%'};
        else
            detailsUI.String={sprintf('차량   %s kg',num2comma(state.mass)), ...
                '노면 마찰계수   0.70','구동력 연동 제동 해제'};
        end
        if isempty(state.current) && ~isempty(state.bus) && isgraphics(state.bus)
            roadScene();
        end
    end

    function name=caseName()
        ratios=[12 16 18 19 19.2 20];
        if strcmp(state.mode,'ratio')
            name=sprintf('%g:1',ratios(ratioUI.Value));
        elseif gainUI.Value==2
            name='속도 보정';
        else
            name='기본 제어';
        end
    end

    function resetView()
        clearpoints(lineNow); clearpoints(lineOld); set(dot,'XData',0,'YData',0);
        cursor.Value=0; state.reach=NaN; state.oldIndex=0; state.lastT=-1;
        clockUI.String='모델 시간   0.00 s'; speedUI.String='차속   0.0 km/h';
        distanceUI.String='수평 이동   0.00 m'; messageUI.String='10 km/h 도달 목표   6.00초';
        updateLegend(); roadScene(); drawnow;
    end

    function updateLegend()
        if isempty(state.previous)
            legendUI.String=['실선   ' caseName()];
        else
            legendUI.String=['실선   ' caseName() '       파선   직전 ' state.previous.name];
        end
    end

    function roadScene()
        cla(road); hold(road,'on'); axis(road,'off');
        pitch=state.grade/100; x=[-5.5 36];
        yHi=max(6.4,36*pitch+2); yLo=yHi-8.7;
        if yLo> -1.45; yLo=-1.45; end
        set(road,'XLim',x,'YLim',[yLo yHi]);
        patch(road,[x fliplr(x)],[pitch*x yLo yLo],[.93 .95 .94],'EdgeColor','none');
        plot(road,x,pitch*x,'Color',[.27 .42 .40],'LineWidth',2.2);
        for metre=[0 10 20 30]
            plot(road,[metre metre],[metre*pitch metre*pitch-.35],'Color',[.39 .50 .47],'LineWidth',1.1);
            tag=sprintf('%d m',metre); if metre==0; tag='정류장  0 m'; end
            text(road,metre,metre*pitch-.56,tag,'FontName',font,'FontSize',11,'Color',gray, ...
                'HorizontalAlignment','center','VerticalAlignment','top');
        end
        % Schematic bus; its origin follows the logged horizontal displacement.
        g=hgtransform('Parent',road); state.bus=g;
        p=@(x,y,c)patch('Parent',g,'XData',x,'YData',y,'FaceColor',c,'EdgeColor','none');
        p([-2.75 -2.75 -2.45 2.06 2.67 2.70 2.46 -2.54], ...
            [.40 1.84 2.16 2.16 1.77 .55 .35 .35],teal);
        p([-2.5 -2.5 1.9 2.35 2.35],[1.02 1.86 1.86 1.49 1.02], [.77 .93 .94]);
        for post=[-1.50 -.46 .58 1.63]
            p([post post+.09 post+.09 post],[1.00 1.00 1.90 1.90],teal);
        end
        p([1.65 2.10 2.10 1.65],[.48 .48 1.39 1.39],[.12 .37 .38]);
        p([-2.65 2.49 2.49 -2.65],[.65 .65 .73 .73],[.86 .95 .78]);
        p([2.48 2.69 2.69 2.48],[.63 .63 .82 .82],[1 .84 .35]);
        ang=linspace(0,2*pi,28);
        for wheel=[-1.75 1.55]
            p(wheel+.405*cos(ang),.405+.405*sin(ang),navy);
            p(wheel+.175*cos(ang),.405+.175*sin(ang),[.78 .85 .85]);
        end
        setBus(0); 
    end

    function setBus(x)
        pitch=state.grade/100; theta=atan(pitch);
        state.bus.Matrix=makehgtform('translate',[x pitch*x 0],'zrotate',theta);
    end

    function runNow(varargin)
        if state.busy, return, end
        state.busy=true; state.previous=state.current;
        allControls=[modeUI loadUI gradeUI ratioUI gainUI button];
        set(allControls,'Enable','inactive'); button.String='모델 실행 중';
        resetView(); 
        cleanup=onCleanup(@finishRun); %#ok<NASGU>
        if strcmp(state.mode,'ratio'), model='sb03_e_minibus';else, model='sb03_estimate_bench';end
        modelFile=fullfile(folder,[model '.slx']);
        if ~bdIsLoaded(model)
            load_system(modelFile);state.models{end+1}=model;
        else
            assert(strcmpi(get_param(model,'FileName'),modelFile), ...
                '같은 이름의 모델이 이미 열려 있습니다. 시연시작.cmd로 독립 세션을 여세요.');
        end
        probe=[model '/Live display tap'];
        if getSimulinkBlockHandle(probe)==-1
            add_block('simulink/User-Defined Functions/Level-2 MATLAB S-Function',probe, ...
                'FunctionName','sb03_live_sink','Position',[1520 465 1655 505]);
            add_line(model,'Channels/1','Live display tap/1','autorouting','off');
        end
        ws=get_param(model,'ModelWorkspace');
        rd=ws.getVariable('road_data'); dr=ws.getVariable('drive_data'); brakes=ws.getVariable('brake_data');
        ratios=[12 16 18 19 19.2 20];
        rd(1)=state.mass; rd(9)=state.grade/100; rd(10)=0;
        dr(1)=ratios(ratioUI.Value); brakes(1:2)=[.70 1];
        in=Simulink.SimulationInput(model);
        in=in.setVariable('road_data',rd,'Workspace',model);
        in=in.setVariable('drive_data',dr,'Workspace',model);
        in=in.setVariable('brake_data',brakes,'Workspace',model);
        if strcmp(state.mode,'feedback')
            ctrl=ws.getVariable('control_data'); ctrl(7)=(gainUI.Value-1)*1.2;
            est=rd; est(1)=5775; est(9)=.098;
            in=in.setVariable('control_data',ctrl,'Workspace',model);
            in=in.setVariable('controller_road_data',est,'Workspace',model);
        end
        pacing='on'; if state.recording, pacing='off'; end
        in=in.setModelParameter('StopTime','10','ReturnWorkspaceOutputs','on','EnablePacing',pacing,'PacingRate','1');
        setappdata(groot,'SB03LiveDisplayCallback',@tick);
        logged=sim(in); 
        times=logged.telemetry.time(:); values=logged.telemetry.signals.values;
        run=struct('t',times,'x',values(:,1),'v',3.6*values(:,3),'name',caseName(),'t10',NaN);
        idx=find(run.v>=10,1);
        if ~isempty(idx), run.t10=interp1(run.v(idx-1:idx),run.t(idx-1:idx),10);end
        state.current=run;
        if isfinite(run.t10)
            messageUI.String=sprintf('10 km/h 도달   %.2f초   /   목표 6.00초',run.t10);
        else
            messageUI.String='10초 동안 10 km/h 미도달';
        end
        drawnow;
    end

    function finishRun
        if isappdata(groot,'SB03LiveDisplayCallback'),rmappdata(groot,'SB03LiveDisplayCallback');end
        state.busy=false;
        if isgraphics(fig)
            set([modeUI loadUI gradeUI ratioUI button],'Enable','on');
            if strcmp(state.mode,'feedback'),gainUI.Enable='on';end
            button.String='Simulink 실행'; drawnow;
        end
    end

    function tick(t,x,v)
        previousT=state.lastT;
        if t<=previousT+1e-7,return,end
        if previousT>=0 && ~isfinite(state.reach) && v>=10
            [tp,vp]=getpoints(lineNow); previousV=vp(end);
            state.reach=tp(end)+(10-previousV)/(v-previousV)*(t-tp(end));
            messageUI.String=sprintf('10 km/h 도달   %.2f초   /   목표 6.00초',state.reach);
        end
        state.lastT=t;
        if ~isempty(state.previous)
            % Reveal both runs only up to the current simulation instant.
            oldV=interp1(state.previous.t,state.previous.v,t,'linear');
            addpoints(lineOld,t,oldV);
        end
        addpoints(lineNow,t,v); set(dot,'XData',t,'YData',v); cursor.Value=t;
        setBus(x);
        clockUI.String=sprintf('모델 시간   %.2f s',t);
        speedUI.String=sprintf('차속   %.1f km/h',v);
        distanceUI.String=sprintf('수평 이동   %.2f m',x);
        drawnow;
        if ~isempty(state.monitor), state.monitor(fig,t,x,v); end
    end

    function closeLab(varargin)
        if state.busy,return,end
        for im=1:numel(state.models)
            openModel=state.models{im};
            if bdIsLoaded(openModel),close_system(openModel,0);end
        end
        delete(fig);
    end
end

function out=num2comma(n)
out=char(regexprep(string(n),'(\d)(?=(\d{3})+$)','$1,'));
end
