function sb03_live_sink(block)
% Display-only 50 ms tap on the original model's 20-channel telemetry bus.
block.NumDialogPrms=0;
block.NumInputPorts=1;
block.NumOutputPorts=0;
block.SetPreCompInpPortInfoToDynamic;
block.InputPort(1).Dimensions=20;
block.InputPort(1).DatatypeID=0;
block.InputPort(1).Complexity='Real';
block.InputPort(1).DirectFeedthrough=true;
block.SampleTimes=[.05 0];
block.SimStateCompliance='DefaultSimState';
block.RegBlockMethod('Outputs',@emit);
end

function emit(block)
viewer=getappdata(groot,'SB03LiveDisplayCallback');
if ~isempty(viewer)
    channel=block.InputPort(1).Data;
    viewer(block.CurrentTime,channel(1),channel(3)*3.6);
end
end
